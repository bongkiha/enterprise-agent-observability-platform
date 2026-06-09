export interface RunAgentTaskInput {
  tenantId: string;
  agentId: string;
  taskId: string;
  prompt: string;
  operatorId: string;
  traceId?: string;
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

