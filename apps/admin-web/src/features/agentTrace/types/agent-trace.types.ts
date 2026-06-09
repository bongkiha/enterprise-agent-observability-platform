export type RiskLevel = "LOW" | "MEDIUM" | "HIGH";

export interface AgentTraceRecord {
  id: string;
  tenantId: string;
  traceId: string;
  agentId: string;
  taskId: string;
  operatorId: string;
  startedAt: string;
  endedAt?: string | null;
  status: "RUNNING" | "COMPLETED" | "FAILED";
  createdAt: string;
}

export interface AgentTraceSpanRecord {
  id: string;
  traceId: string;
  spanId: string;
  parentSpanId?: string | null;
  name: string;
  kind: "AGENT" | "MODEL" | "TOOL" | "SYSTEM";
  startedAt: string;
  endedAt?: string | null;
  latencyMs: number;
  status: "SUCCESS" | "FAILED";
}

export interface AgentToolCallRecord {
  id: string;
  tenantId: string;
  agentId: string;
  taskId: string;
  traceId: string;
  spanId?: string | null;
  toolName: string;
  inputDigest: string;
  outputDigest?: string | null;
  latencyMs: number;
  status: "SUCCESS" | "FAILED" | "BLOCKED";
  riskLevel: RiskLevel;
  sensitiveDataHit: boolean;
  operatorId: string;
  riskReason?: string | null;
  createdAt: string;
}

export interface PageResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface TraceQuery {
  tenantId: string;
  agentId?: string;
  taskId?: string;
  riskLevel?: RiskLevel;
  createdAtFrom?: string;
  createdAtTo?: string;
  page: number;
  pageSize: number;
}

export interface TraceDetail {
  trace: AgentTraceRecord;
  spans: AgentTraceSpanRecord[];
  toolCalls: AgentToolCallRecord[];
}

