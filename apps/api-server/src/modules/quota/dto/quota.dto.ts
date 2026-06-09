export interface DeductQuotaDto {
  tenantId: string;
  agentId: string;
  taskId?: string;
  requestId: string;
  amount: number;
  dailyLimit?: number;
}

export interface DeductQuotaResult {
  code: "SUCCESS" | "DUPLICATE" | "INSUFFICIENT_QUOTA" | "AGENT_DAILY_LIMIT_EXCEEDED";
  tenantId: string;
  agentId: string;
  requestId: string;
  amount: number;
  remaining: number;
  used: number;
  agentDailyUsed: number;
}

export interface TenantQuotaView {
  tenantId: string;
  totalQuota: number;
  remainingQuota: number;
  usedQuota: number;
  agentDailyLimit: number;
}

export interface RollbackQuotaDto {
  tenantId: string;
  agentId: string;
  requestId: string;
  originalRequestId?: string;
  amount: number;
  reason: string;
}

export interface ManualReconcileDto {
  tenantId?: string;
  mode?: "CHECK_ONLY" | "SYNC_REDIS_TO_POSTGRES" | "SYNC_POSTGRES_TO_REDIS";
}

export interface QueryReconciliationLogsDto {
  tenantId?: string;
  status?: "OPEN" | "FIXED" | "IGNORED";
  type?: "MISMATCH" | "ROLLBACK" | "MANUAL_SYNC";
  page?: number;
  pageSize?: number;
}

export interface HandleReconciliationLogDto {
  status: "FIXED" | "IGNORED";
  note?: string;
}

export interface ReconciliationLogView {
  id: string;
  tenantId: string;
  type: string;
  status: string;
  redisRemaining: number;
  redisUsed: number;
  postgresRemaining: number;
  postgresUsed: number;
  diffRemaining: number;
  diffUsed: number;
  requestId: string;
  handledBy?: string | null;
  handledAt?: string | null;
  handleNote?: string | null;
  createdAt: string;
}

export interface PaginatedReconciliationLogs {
  items: ReconciliationLogView[];
  total: number;
  page: number;
  pageSize: number;
}
