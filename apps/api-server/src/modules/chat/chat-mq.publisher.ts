import { logger } from "../../logger/pino.logger";
import { mqPublisher } from "../mq/mq.publisher";

export interface ChatMessagePersistEvent {
  eventType: "chat.message.persist";
  messageId: string;
  tenantId: string;
  conversationId: string;
  senderId: string;
  type: "TEXT" | "SYSTEM";
  content: string;
  metadata?: Record<string, unknown>;
  occurredAt: string;
}

export class ChatMqPublisher {
  async publishMessagePersist(event: ChatMessagePersistEvent): Promise<void> {
    try {
      await mqPublisher.publish({
        routingKey: "chat.message.persist",
        payload: event,
        messageId: event.messageId
      });
    } catch {
      logger.warn({ event, module: "chat" }, "rabbitmq unavailable, persisting chat message synchronously is not enabled");
      throw new Error("CHAT_MQ_UNAVAILABLE");
    }
  }
}
