import { AppDataSource } from "../../config/data-source";
import { DeadLetterMessage } from "./entities/dead-letter-message.entity";

export interface SaveDeadLetterInput {
  queueName: string;
  routingKey: string;
  messageId?: string | null;
  payload: Record<string, unknown>;
  failureReason: string;
  retryCount: number;
}

// DeadLetterMessageRepository persists failed messages so operators can inspect and requeue them later.
export class DeadLetterMessageRepository {
  async save(input: SaveDeadLetterInput): Promise<DeadLetterMessage> {
    const repo = AppDataSource.getRepository(DeadLetterMessage);
    return repo.save(
      repo.create({
        queueName: input.queueName,
        routingKey: input.routingKey,
        messageId: input.messageId ?? null,
        payload: input.payload,
        failureReason: input.failureReason,
        retryCount: input.retryCount,
        status: "PENDING_REQUEUE"
      })
    );
  }
}

