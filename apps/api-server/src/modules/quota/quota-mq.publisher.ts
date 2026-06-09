import { logger } from "../../logger/pino.logger";
import type { DeductQuotaResult } from "./dto/quota.dto";
import { mqPublisher } from "../mq/mq.publisher";

export interface QuotaLedgerPersistEvent {
  eventType: "quota.ledger.persist";
  tenantId: string;
  agentId: string;
  taskId?: string;
  requestId: string;
  amount: number;
  remainingAfter: number;
  usedAfter: number;
  occurredAt: string;
}

export interface QuotaRollbackEvent {
  eventType: "quota.rollback";
  tenantId: string;
  agentId: string;
  requestId: string;
  originalRequestId?: string;
  amount: number;
  reason: string;
  occurredAt: string;
}

// The MQ publisher decouples hot Redis deduction from PostgreSQL ledger persistence.
export class QuotaMqPublisher {
  async publishLedgerPersist(result: DeductQuotaResult, taskId?: string): Promise<void> {
    const event: QuotaLedgerPersistEvent = {
      eventType: "quota.ledger.persist",
      tenantId: result.tenantId,
      agentId: result.agentId,
      taskId,
      requestId: result.requestId,
      amount: result.amount,
      remainingAfter: result.remaining,
      usedAfter: result.used,
      occurredAt: new Date().toISOString()
    };

    try {
      await mqPublisher.publish({
        routingKey: "quota.ledger.persist",
        payload: event,
        messageId: result.requestId
      });
    } catch {
      logger.warn({ event, module: "quota" }, "rabbitmq channel unavailable, ledger event skipped");
    }
  }

  async publishRollback(input: Omit<QuotaRollbackEvent, "eventType" | "occurredAt">): Promise<void> {
    const event: QuotaRollbackEvent = {
      eventType: "quota.rollback",
      ...input,
      occurredAt: new Date().toISOString()
    };

    try {
      await mqPublisher.publish({
        routingKey: "quota.rollback",
        payload: event,
        messageId: input.requestId
      });
    } catch {
      logger.warn({ event, module: "quota" }, "rabbitmq channel unavailable, rollback event skipped");
    }
  }
}
