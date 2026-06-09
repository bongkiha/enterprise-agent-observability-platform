export interface CreateAgentTaskDto {
  tenantId: string;
  agentId: string;
  agentVersionId?: string;
  operatorId: string;
  prompt: string;
  traceId?: string;
}

export interface TransitionAgentTaskDto {
  tenantId: string;
  operatorId: string;
  reason?: string;
  metadata?: Record<string, unknown>;
}

export interface CompleteAgentTaskDto extends TransitionAgentTaskDto {
  resultSummary?: string;
}

export interface FailAgentTaskDto extends TransitionAgentTaskDto {
  failureReason: string;
}

