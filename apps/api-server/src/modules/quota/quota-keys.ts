export function tenantRemainingKey(tenantId: string): string {
  return `quota:tenant:${tenantId}:remaining`;
}

export function tenantUsedKey(tenantId: string): string {
  return `quota:tenant:${tenantId}:used`;
}

export function agentDailyLimitKey(agentId: string): string {
  return `quota:agent:${agentId}:daily_limit`;
}

export function agentDailyUsedKey(tenantId: string, agentId: string, date: string): string {
  return `quota:agent:${tenantId}:${agentId}:${date}:used`;
}

export function quotaDeductRecordKey(requestId: string): string {
  return `quota:deduct:record:${requestId}`;
}

export function quotaRollbackRecordKey(requestId: string): string {
  return `quota:rollback:record:${requestId}`;
}
