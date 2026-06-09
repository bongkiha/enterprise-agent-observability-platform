import { logger } from "../../logger/pino.logger";

export interface AuditLogInput {
  tenantId?: string;
  operatorId?: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  requestId: string;
  ip?: string;
  result: "SUCCESS" | "FAILED";
  reason?: string;
}

// Audit logs preserve important security and permission operations for later investigation.
export function writeAuditLog(input: AuditLogInput): void {
  logger.info(
    {
      ...input,
      module: "audit",
      createdAt: new Date().toISOString()
    },
    "audit event"
  );
}

