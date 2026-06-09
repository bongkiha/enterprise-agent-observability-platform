export interface CloudAiEngineConfig {
  provider: "openai";
  baseUrl: string;
  model: string;
  requestTimeoutMs: number;
  apiKeyConfigured: boolean;
  apiKeyPreview: string | null;
}

export interface UpdateCloudAiEngineConfigRequest {
  apiKey?: string;
  baseUrl?: string;
  model?: string;
  requestTimeoutMs?: number;
}

export interface RunAgentTaskRequest {
  tenantId: string;
  agentId: string;
  taskId: string;
  operatorId: string;
  prompt: string;
  toolNames?: string[];
}

export interface RunAgentTaskResult {
  taskId: string;
  traceId: string;
  status: "COMPLETED" | "WAITING_APPROVAL" | "FAILED";
  output: string;
  tokenUsage: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  toolCalls: Array<{
    toolName: string;
    riskLevel: "LOW" | "MEDIUM" | "HIGH";
    latencyMs: number;
    status: "SUCCESS" | "BLOCKED";
  }>;
  auditReportId: string;
}
