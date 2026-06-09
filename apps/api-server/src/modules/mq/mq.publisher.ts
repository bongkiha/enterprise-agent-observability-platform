import { getRabbitMqChannel } from "../../providers/rabbitmq.provider";
import { AppError } from "../../middlewares/error.middleware";
import { MQ_EXCHANGE } from "./mq.constants";

export interface PublishMessageOptions {
  routingKey: string;
  payload: object;
  messageId: string;
  headers?: Record<string, string | number | boolean>;
}

// MqPublisher standardizes durable domain-event publishing with messageId for idempotent consumers.
export class MqPublisher {
  async publish(options: PublishMessageOptions): Promise<void> {
    const channel = getRabbitMqChannel();
    if (!channel) {
      throw new AppError("MQ_CHANNEL_UNAVAILABLE", "RabbitMQ channel is unavailable", 503);
    }

    await channel.assertExchange(MQ_EXCHANGE, "topic", { durable: true });
    channel.publish(MQ_EXCHANGE, options.routingKey, Buffer.from(JSON.stringify(options.payload)), {
      contentType: "application/json",
      persistent: true,
      messageId: options.messageId,
      headers: options.headers
    });
  }
}

export const mqPublisher = new MqPublisher();
