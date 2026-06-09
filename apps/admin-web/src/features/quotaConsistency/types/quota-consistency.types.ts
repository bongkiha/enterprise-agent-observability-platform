export interface ReconciliationLog {
  id: string;
  tenantId: string;
  type: "MISMATCH" | "ROLLBACK" | "MANUAL_SYNC";
  status: "OPEN" | "FIXED" | "IGNORED";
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

export interface ReconciliationLogPage {
  items: ReconciliationLog[];
  total: number;
  page: number;
  pageSize: number;
}

export interface ReconciliationQuery {
  tenantId?: string;
  status?: string;
  type?: string;
  page: number;
  pageSize: number;
}

export interface ManualReconcilePayload {
  tenantId?: string;
  mode: "CHECK_ONLY" | "SYNC_REDIS_TO_POSTGRES" | "SYNC_POSTGRES_TO_REDIS";
}

export interface ManualRollbackPayload {
  tenantId: string;
  agentId: string;
  requestId: string;
  originalRequestId?: string;
  amount: number;
  reason: string;
}
