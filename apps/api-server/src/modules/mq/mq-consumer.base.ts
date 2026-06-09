import type { Channel, ConsumeMessage } from "amqplib";
import { logger } from "../../logger/pino.logger";
import { getRabbitMqChannel } from "../../providers/rabbitmq.provider";
import {
  deadLetterQueueName,
  MQ_DEAD_LETTER_EXCHANGE,
  MQ_RETRY_EXCHANGE,
  MQ_ROUTING_KEYS,
  type MqQueueName
} from "./mq.constants";
import { DeadLetterMessageRepository } from "./dead-letter-message.repository";

export interface MqMessageContext<TPayload> {
  queueName: MqQueueName;
  routingKey: string;
  messageId: string;
  retryCount: number;
  payload: TPayload;
}

export interface IdempotencyStore {
  has(messageId: string): Promise<boolean>;
  mark(messageId: string): Promise<void>;
}

export class InMemoryIdempotencyStore implements IdempotencyStore {
  private readonly processed = new Set<string>();

  async has(messageId: string): Promise<boolean> {
    return this.processed.has(messageId);
  }

  async mark(messageId: string): Promise<void> {
    this.processed.add(messageId);
  }
}

export interface MqConsumerOptions {
  queueName: MqQueueName;
  maxRetry?: number;
  idempotencyStore?: IdempotencyStore;
  deadLetterRepository?: DeadLetterMessageRepository;
}

// MqConsumerBase enforces idempotency, retry routing, DLQ routing, and dead-letter persistence.
export abstract class MqConsumerBase<TPayload extends Record<string, unknown>> {
  protected readonly maxRetry: number;
  protected readonly idempotencyStore: IdempotencyStore;
  protected readonly deadLetterRepository: DeadLetterMessageRepository;
  readonly queueName: MqQueueName;

  constructor(options: MqConsumerOptions) {
    this.queueName = options.queueName;
    this.maxRetry = options.maxRetry ?? 3;
    this.idempotencyStore = options.idempotencyStore ?? new InMemoryIdempotencyStore();
    this.deadLetterRepository = options.deadLetterRepository ?? new DeadLetterMessageRepository();
  }

  async start(): Promise<void> {
    const channel = getRabbitMqChannel();
    if (!channel) {
      throw new Error("RabbitMQ channel is unavailable");
    }

    await channel.prefetch(10);
    await channel.consume(this.queueName, (message) => {
      if (message) {
        void this.consume(message, channel);
      }
    });
  }

  async consume(message: ConsumeMessage, channel: Pick<Channel, "ack" | "nack" | "publish">): Promise<void> {
    const context = this.createContext(message);

    if (await this.idempotencyStore.has(context.messageId)) {
      channel.ack(message);
      return;
    }

    try {
      await this.handle(context);
      await this.idempotencyStore.mark(context.messageId);
      channel.ack(message);
    } catch (error) {
      await this.handleFailure(context, message, channel, error);
    }
  }

  protected abstract handle(context: MqMessageContext<TPayload>): Promise<void>;

  private createContext(message: ConsumeMessage): MqMessageContext<TPayload> {
    const payload = JSON.parse(message.content.toString()) as TPayload;
    const retryCount = Number(message.properties.headers?.["x-retry-count"] ?? 0);
    const messageId =
      message.properties.messageId ??
      String(payload.requestId ?? payload.id ?? `${this.queueName}:${Date.now()}:${Math.random()}`);

    return {
      queueName: this.queueName,
      routingKey: message.fields.routingKey,
      messageId,
      retryCount,
      payload
    };
  }

  private async handleFailure(
    context: MqMessageContext<TPayload>,
    message: ConsumeMessage,
    channel: Pick<Channel, "ack" | "nack" | "publish">,
    error: unknown
  ): Promise<void> {
    const reason = error instanceof Error ? error.message : String(error);
    const nextRetry = context.retryCount + 1;

    logger.error(
      { err: error, queueName: context.queueName, messageId: context.messageId, retryCount: nextRetry },
      "mq consumer failed"
    );

    if (nextRetry <= this.maxRetry) {
      channel.publish(MQ_RETRY_EXCHANGE, MQ_ROUTING_KEYS[this.queueName], message.content, {
        contentType: message.properties.contentType,
        persistent: true,
        messageId: context.messageId,
        headers: {
          ...(message.properties.headers ?? {}),
          "x-retry-count": nextRetry
        }
      });
      channel.ack(message);
      return;
    }

    channel.publish(MQ_DEAD_LETTER_EXCHANGE, MQ_ROUTING_KEYS[this.queueName], message.content, {
      contentType: message.properties.contentType,
      persistent: true,
      messageId: context.messageId,
      headers: {
        ...(message.properties.headers ?? {}),
        "x-retry-count": nextRetry,
        "x-death-reason": reason
      }
    });
    await this.deadLetterRepository.save({
      queueName: deadLetterQueueName(this.queueName),
      routingKey: context.routingKey,
      messageId: context.messageId,
      payload: context.payload,
      failureReason: reason,
      retryCount: nextRetry
    });
    channel.ack(message);
  }
}

