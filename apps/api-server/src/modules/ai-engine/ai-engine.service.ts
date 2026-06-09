import { AppError } from "../../middlewares/error.middleware";
import { writeAuditLog } from "../audit/audit.service";
import type {
  AnalyzeToolRiskInput,
  AnalyzeToolRiskResult
} from "./dto/analyze-tool-risk.dto";
import type {
  GenerateAuditReportInput,
  GenerateAuditReportResult
} from "./dto/generate-audit-report.dto";
import type { RunAgentTaskInput, RunAgentTaskResult } from "./dto/run-agent-task.dto";
import type { AiEngine } from "./engines/ai-engine.interface";
import { CloudLLMEngine } from "./engines/cloud-llm-engine";
import { LocalModelEngine } from "./engines/local-model-engine";
import { MockAiEngine } from "./engines/mock-ai-engine";
import { loadConfig, type ApiServerConfig } from "../../config/env";

export type AiEngineKind = "mock" | "cloud" | "local";
export interface CloudAiEngineConfigView {
  provider: "openai";
  baseUrl: string;
  model: string;
  requestTimeoutMs: number;
  apiKeyConfigured: boolean;
  apiKeyPreview: string | null;
}

export interface UpdateCloudAiEngineConfigInput {
  apiKey?: string;
  baseUrl?: string;
  model?: string;
  requestTimeoutMs?: number;
}

// AiEngineService chooses a model engine and adds governance audit around model execution.
export class AiEngineService {
  private cloudConfig: ApiServerConfig["aiEngine"] = loadConfig().aiEngine;
  private readonly engines: Record<AiEngineKind, AiEngine> = {
    mock: new MockAiEngine(),
    cloud: new CloudLLMEngine(this.cloudConfig),
    local: new LocalModelEngine()
  };

  async runAgentTask(
    input: RunAgentTaskInput,
    requestId: string,
    engineKind: AiEngineKind = "mock"
  ): Promise<RunAgentTaskResult> {
    this.validateRunInput(input);
    const engine = this.getEngine(engineKind);
    const result = await engine.runAgentTask(input);

    writeAuditLog({
      tenantId: input.tenantId,
      operatorId: input.operatorId,
      action: "AI_ENGINE_RUN_AGENT_TASK",
      resourceType: "agent_task",
      resourceId: input.taskId,
      requestId,
      result: "SUCCESS"
    });

    return result;
  }

  async analyzeToolRisk(
    input: AnalyzeToolRiskInput,
    engineKind: AiEngineKind = "mock"
  ): Promise<AnalyzeToolRiskResult> {
    this.validateToolRiskInput(input);
    return this.getEngine(engineKind).analyzeToolRisk(input);
  }

  async generateAuditReport(
    input: GenerateAuditReportInput,
    engineKind: AiEngineKind = "mock"
  ): Promise<GenerateAuditReportResult> {
    return this.getEngine(engineKind).generateAuditReport(input);
  }

  getCloudConfig(): CloudAiEngineConfigView {
    return {
      provider: "openai",
      baseUrl: this.cloudConfig.openaiBaseUrl,
      model: this.cloudConfig.openaiModel,
      requestTimeoutMs: this.cloudConfig.requestTimeoutMs,
      apiKeyConfigured: Boolean(this.cloudConfig.openaiApiKey),
      apiKeyPreview: this.maskApiKey(this.cloudConfig.openaiApiKey)
    };
  }

  updateCloudConfig(input: UpdateCloudAiEngineConfigInput, requestId: string): CloudAiEngineConfigView {
    const nextConfig = {
      ...this.cloudConfig,
      openaiApiKey: input.apiKey?.trim() || this.cloudConfig.openaiApiKey,
      openaiBaseUrl: input.baseUrl?.trim() || this.cloudConfig.openaiBaseUrl,
      openaiModel: input.model?.trim() || this.cloudConfig.openaiModel,
      requestTimeoutMs: input.requestTimeoutMs ?? this.cloudConfig.requestTimeoutMs
    };
    this.validateCloudConfig(nextConfig);
    this.cloudConfig = nextConfig;
    this.engines.cloud = new CloudLLMEngine(this.cloudConfig);

    writeAuditLog({
      tenantId: "platform",
      operatorId: "admin-web",
      action: "AI_ENGINE_CLOUD_CONFIG_UPDATE",
      resourceType: "ai_engine",
      resourceId: "openai",
      requestId,
      result: "SUCCESS"
    });

    return this.getCloudConfig();
  }

  private getEngine(engineKind: AiEngineKind): AiEngine {
    const engine = this.engines[engineKind];
    if (!engine) {
      throw new AppError("AI_ENGINE_UNKNOWN", "AI engine is not supported", 400);
    }

    return engine;
  }

  private validateRunInput(input: RunAgentTaskInput): void {
    for (const field of ["tenantId", "agentId", "taskId", "prompt", "operatorId"] as const) {
      if (!input[field]) {
        throw new AppError("VALIDATION_ERROR", `${field} is required`, 400);
      }
    }
  }

  private validateToolRiskInput(input: AnalyzeToolRiskInput): void {
    for (const field of [
      "tenantId",
      "agentId",
      "taskId",
      "traceId",
      "toolName",
      "inputDigest",
      "operatorId"
    ] as const) {
      if (!input[field]) {
        throw new AppError("VALIDATION_ERROR", `${field} is required`, 400);
      }
    }
  }

  private validateCloudConfig(config: ApiServerConfig["aiEngine"]): void {
    if (!config.openaiBaseUrl.startsWith("https://") && !config.openaiBaseUrl.startsWith("http://localhost")) {
      throw new AppError("AI_ENGINE_CONFIG_INVALID", "Cloud model baseUrl must use https", 400);
    }

    if (!config.openaiModel) {
      throw new AppError("AI_ENGINE_CONFIG_INVALID", "Cloud model is required", 400);
    }

    if (config.requestTimeoutMs < 1000 || config.requestTimeoutMs > 120000) {
      throw new AppError("AI_ENGINE_CONFIG_INVALID", "requestTimeoutMs must be between 1000 and 120000", 400);
    }
  }

  private maskApiKey(apiKey?: string): string | null {
    if (!apiKey) {
      return null;
    }

    if (apiKey.length <= 10) {
      return `${apiKey.slice(0, 2)}***`;
    }

    return `${apiKey.slice(0, 7)}...${apiKey.slice(-4)}`;
  }
}

export const aiEngineService = new AiEngineService();
