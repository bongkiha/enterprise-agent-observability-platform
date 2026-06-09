import { createHash, randomUUID } from "node:crypto";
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

// MockAiEngine gives tests and local demos deterministic behavior without calling a real model provider.
export class MockAiEngine implements AiEngine {
  readonly name = "mock-ai-engine";

  async runAgentTask(input: RunAgentTaskInput): Promise<RunAgentTaskResult> {
    const traceId = input.traceId ?? `trace_${randomUUID()}`;
    const toolCalls = (input.toolNames ?? ["trace.search"]).map((toolName) => {
      const risk = this.estimateToolRisk(toolName, input.prompt);
      return {
        toolName,
        riskLevel: risk.riskLevel,
        latencyMs: 25,
        status: risk.approvalRequired ? ("BLOCKED" as const) : ("SUCCESS" as const)
      };
    });
    const hasBlockedTool = toolCalls.some((toolCall) => toolCall.status === "BLOCKED");
    const promptTokens = Math.max(1, Math.ceil(input.prompt.length / 4));
    const completionTokens = 42;

    return {
      taskId: input.taskId,
      traceId,
      status: hasBlockedTool ? "WAITING_APPROVAL" : "COMPLETED",
      output: `Mock response for agent ${input.agentId}: governance checks completed.`,
      tokenUsage: {
        promptTokens,
        completionTokens,
        totalTokens: promptTokens + completionTokens
      },
      toolCalls,
      auditReportId: this.digest(`${input.tenantId}:${input.taskId}:${traceId}`)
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
        "Persist trace spans asynchronously for observability.",
        "Review high-risk tool calls before execution.",
        "Correlate token usage with tenant quota ledger."
      ]
    };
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
        ...(!sensitiveDataHit && !destructiveTool ? ["mock_policy_passed"] : [])
      ]
    };
  }

  private digest(value: string): string {
    return createHash("sha256").update(value).digest("hex").slice(0, 24);
  }
}

