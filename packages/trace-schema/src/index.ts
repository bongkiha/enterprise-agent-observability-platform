export type AgentTaskStatus =
  | "CREATED"
  | "RUNNING"
  | "TOOL_CALLING"
  | "WAITING_APPROVAL"
  | "APPROVED"
  | "COMPLETED"
  | "FAILED"
  | "BLOCKED"
  | "REJECTED"
  | "CANCELLED";

export interface AgentTrace {
  traceId: string;
  tenantId: string;
  agentId: string;
  taskId: string;
  startedAt: string;
  endedAt?: string;
}

export interface AgentTraceSpan {
  spanId: string;
  traceId: string;
  parentSpanId?: string;
  name: string;
  latencyMs: number;
}

export interface AgentToolCallAudit {
  tenantId: string;
  agentId: string;
  taskId: string;
  traceId: string;
  toolName: string;
  inputDigest: string;
  outputDigest?: string;
  latencyMs: number;
  status: "SUCCESS" | "FAILED" | "BLOCKED";
  riskLevel: "LOW" | "MEDIUM" | "HIGH";
  sensitiveDataHit: boolean;
  operatorId: string;
  createdAt: string;
}

