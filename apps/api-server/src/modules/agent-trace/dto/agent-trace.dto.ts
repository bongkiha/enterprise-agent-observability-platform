import type { ToolCallRiskLevel } from "../enums/tool-call-risk-level.enum";
import type { ToolCallStatus } from "../enums/tool-call-status.enum";

export interface CreateTraceDto {
  tenantId: string;
  traceId: string;
  agentId: string;
  taskId: string;
  operatorId: string;
  startedAt?: string;
  endedAt?: string;
  status?: "RUNNING" | "COMPLETED" | "FAILED";
  metadata?: Record<string, unknown>;
}

export interface CreateSpanDto {
  tenantId: string;
  traceId: string;
  spanId: string;
  parentSpanId?: string;
  agentId: string;
  taskId: string;
  name: string;
  kind: "AGENT" | "MODEL" | "TOOL" | "SYSTEM";
  startedAt?: string;
  endedAt?: string;
  latencyMs?: number;
  status?: "SUCCESS" | "FAILED";
  attributes?: Record<string, unknown>;
}

export interface RecordToolCallDto {
  tenantId: string;
  agentId: string;
  taskId: string;
  traceId: string;
  spanId?: string;
  toolName: string;
  inputDigest: string;
  outputDigest?: string;
  latencyMs: number;
  status: ToolCallStatus;
  riskLevel: ToolCallRiskLevel;
  sensitiveDataHit: boolean;
  operatorId: string;
  riskReason?: string;
}

export interface TraceQueryDto {
  tenantId: string;
  agentId?: string;
  taskId?: string;
  createdAtFrom?: string;
  createdAtTo?: string;
  page?: number;
  pageSize?: number;
}

export interface ToolCallQueryDto extends TraceQueryDto {
  riskLevel?: ToolCallRiskLevel;
}

