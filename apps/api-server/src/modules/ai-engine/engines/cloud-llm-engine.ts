import { createHash, randomUUID } from "node:crypto";
import { loadConfig, type ApiServerConfig } from "../../../config/env";
import { AppError } from "../../../middlewares/error.middleware";
import type {
  AnalyzeToolRiskInput,
  AnalyzeToolRiskResult
} from "../dto/analyze-tool-risk.dto";
import type {
  GenerateAuditReportInput,
  GenerateAuditReportResult
} from "../dto/generate-audit-report.dto";
import type { RunAgentTaskInput, RunAgentTaskResult } from "../dto/run-agent-task.dto";
import type { AiEngine } from "./ai-engine.interface";

type FetchLike = typeof fetch;

interface OpenAiResponsePayload {
  id?: string;
  output_text?: string;
  output?: Array<{
    type?: string;
    content?: Array<{
      type?: string;
      text?: string;
    }>;
  }>;
  usage?: {
    input_tokens?: number;
    output_tokens?: number;
    total_tokens?: number;
  };
  error?: {
    message?: string;
    type?: string;
    code?: string;
  };
}

// CloudLLMEngine adapts OpenAI-compatible Responses API calls into the platform governance contract.
export class CloudLLMEngine implements AiEngine {
  readonly name = "cloud-llm-engine";

  constructor(
    private readonly config: ApiServerConfig["aiEngine"] = loadConfig().aiEngine,
    private readonly fetchClient: FetchLike = fetch
  ) {}

  async runAgentTask(input: RunAgentTaskInput): Promise<RunAgentTaskResult> {
    this.ensureConfigured();
    const traceId = input.traceId ?? `trace_${randomUUID()}`;
    const startedAt = Date.now();
    const payload = await this.createResponse(input, traceId);
    const latencyMs = Date.now() - startedAt;
    const output = this.extractOutputText(payload);
    const toolCalls = (input.toolNames ?? ["model.generate"]).map((toolName) => {
      const risk = this.estimateToolRisk(toolName, `${input.prompt} ${output}`);

      return {
        toolName,
        riskLevel: risk.riskLevel,
        latencyMs,
        status: risk.approvalRequired ? ("BLOCKED" as const) : ("SUCCESS" as const)
      };
    });
    const hasBlockedTool = toolCalls.some((toolCall) => toolCall.status === "BLOCKED");
    const promptTokens = payload.usage?.input_tokens ?? Math.max(1, Math.ceil(input.prompt.length / 4));
    const completionTokens = payload.usage?.output_tokens ?? Math.max(1, Math.ceil(output.length / 4));

    return {
      taskId: input.taskId,
      traceId,
      status: hasBlockedTool ? "WAITING_APPROVAL" : "COMPLETED",
      output,
      tokenUsage: {
        promptTokens,
        completionTokens,
        totalTokens: payload.usage?.total_tokens ?? promptTokens + completionTokens
      },
      toolCalls,
      auditReportId: this.digest(`${input.tenantId}:${input.taskId}:${traceId}:${payload.id ?? ""}`)
    };
  }

  async analyzeToolRisk(input: AnalyzeToolRiskInput): Promise<AnalyzeToolRiskResult> {
    return this.estimateToolRisk(input.toolName, input.inputDigest, input.containsSensitiveData);
  }

  async generateAuditReport(input: GenerateAuditReportInput): Promise<GenerateAuditReportResult> {
    return {
      reportId: this.digest(`${input.tenantId}:${input.traceId}:${input.operatorId}`),
      traceId: input.traceId,
      generatedAt: new Date().toISOString(),
      summary: input.summary,
      recommendations: [
        "Correlate model latency, token usage, and task state transitions in trace detail.",
        "Keep raw prompts out of audit logs unless tenant-level encryption and retention rules are enabled.",
        "Route high-risk tool calls to approval before executing external side effects."
      ]
    };
  }

  private async createResponse(input: RunAgentTaskInput, traceId: string): Promise<OpenAiResponsePayload> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.config.requestTimeoutMs);

    try {
      const response = await this.fetchClient(`${this.config.openaiBaseUrl}/responses`, {
        method: "POST",
        headers: {
          authorization: `Bearer ${this.config.openaiApiKey}`,
          "content-type": "application/json"
        },
        body: JSON.stringify({
          model: this.config.openaiModel,
          input: [
            {
              role: "developer",
              content:
                "You are running inside an enterprise AI Agent governance platform. Return concise, auditable output. Do not reveal secrets."
            },
            {
              role: "user",
              content: input.prompt
            }
          ],
          metadata: {
            tenant_id: input.tenantId,
            agent_id: input.agentId,
            task_id: input.taskId,
            trace_id: traceId,
            operator_id: input.operatorId
          }
        }),
        signal: controller.signal
      });
      const payload = (await response.json()) as OpenAiResponsePayload;

      if (!response.ok) {
        throw new AppError(
          "AI_ENGINE_PROVIDER_ERROR",
          payload.error?.message ?? "Cloud model provider request failed",
          response.status
        );
      }

      return payload;
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }

      if (error instanceof Error && error.name === "AbortError") {
        throw new AppError("AI_ENGINE_TIMEOUT", "Cloud model provider request timed out", 504);
      }

      throw new AppError("AI_ENGINE_PROVIDER_UNAVAILABLE", "Cloud model provider is unavailable", 503);
    } finally {
      clearTimeout(timeout);
    }
  }

  private ensureConfigured(): void {
    if (!this.config.openaiApiKey) {
      throw new AppError("AI_ENGINE_NOT_CONFIGURED", "OPENAI_API_KEY is required for cloud AI engine", 501);
    }
  }

  private extractOutputText(payload: OpenAiResponsePayload): string {
    if (payload.output_text) {
      return payload.output_text;
    }

    const text = payload.output
      ?.flatMap((item) => item.content ?? [])
      .map((content) => content.text)
      .filter(Boolean)
      .join("\n")
      .trim();

    if (!text) {
      throw new AppError("AI_ENGINE_EMPTY_OUTPUT", "Cloud model provider returned empty output", 502);
    }

    return text;
  }

  private estimateToolRisk(
    toolName: string,
    content: string,
    containsSensitiveData = false
  ): AnalyzeToolRiskResult {
    const normalized = `${toolName} ${content}`.toLowerCase();
    const sensitiveDataHit =
      containsSensitiveData ||
      normalized.includes("secret") ||
      normalized.includes("password") ||
      normalized.includes("token");
    const destructiveTool = ["delete", "payment", "quota.rollback", "shell"].some((keyword) =>
      normalized.includes(keyword)
    );
    const riskLevel = sensitiveDataHit || destructiveTool ? "HIGH" : "LOW";

    return {
      riskLevel,
      sensitiveDataHit,
      approvalRequired: riskLevel === "HIGH",
      reasons: [
        ...(sensitiveDataHit ? ["sensitive_data_detected"] : []),
        ...(destructiveTool ? ["high_impact_tool"] : []),
        ...(!sensitiveDataHit && !destructiveTool ? ["cloud_policy_passed"] : [])
      ]
    };
  }

  private digest(value: string): string {
    return createHash("sha256").update(value).digest("hex").slice(0, 24);
  }
}
