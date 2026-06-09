export interface CreateApprovalTaskDto {
  title: string;
  category: "TOOL_CALL" | "RISK_EVENT" | "SECURITY_TICKET" | "MANUAL";
  riskLevel?: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  resourceType: string;
  resourceId: string;
  approverId?: string;
  payload?: Record<string, unknown>;
  timeoutMinutes?: number;
}

export interface DecideApprovalDto {
  comment?: string;
}

export interface CreateSecurityTicketDto {
  tenantId?: string;
  sourceType: "RISK_HIT" | "APPROVAL" | "MANUAL";
  sourceId: string;
  title: string;
  priority?: "P0" | "P1" | "P2" | "P3";
  assigneeId?: string;
  description?: string;
  metadata?: Record<string, unknown>;
}

export interface TransitionTicketDto {
  status: "ASSIGNED" | "PROCESSING" | "WAITING_REVIEW" | "REJECTED" | "ESCALATED" | "CLOSED";
  assigneeId?: string;
  comment?: string;
}

export interface QueryApprovalDto {
  tenantId?: string;
  status?: string;
  page?: number;
  pageSize?: number;
}
