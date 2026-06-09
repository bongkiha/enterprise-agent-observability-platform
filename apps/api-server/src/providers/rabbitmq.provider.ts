import amqp, { type Channel, type ChannelModel } from "amqplib";
import { loadConfig } from "../config/env";
import { logger } from "../logger/pino.logger";
import {
  deadLetterQueueName,
  MQ_DEAD_LETTER_EXCHANGE,
  MQ_EXCHANGE,
  MQ_QUEUES,
  MQ_RETRY_EXCHANGE,
  MQ_ROUTING_KEYS,
  retryQueueName
} from "../modules/mq/mq.constants";

let connection: ChannelModel | null = null;
let channel: Channel | null = null;

// RabbitMQ is reserved for async trace persistence, quota ledger persistence, and audit pipelines.
export async function initializeRabbitMq(): Promise<Channel> {
  if (channel) {
    return channel;
  }

  const config = loadConfig();
  connection = await amqp.connect(config.rabbitmq.url);
  channel = await connection.createChannel();
  await setupRabbitMqTopology(channel);

  connection.on("error", (error) => {
    logger.error({ err: error, module: "rabbitmq" }, "rabbitmq connection error");
  });

  connection.on("close", () => {
    logger.warn({ module: "rabbitmq" }, "rabbitmq connection closed");
    connection = null;
    channel = null;
  });

  return channel;
}

// Publishers and consumers use one shared channel until module-specific channels are introduced.
export function getRabbitMqChannel(): Channel | null {
  return channel;
}

export async function setupRabbitMqTopology(targetChannel: Channel): Promise<void> {
  await targetChannel.assertExchange(MQ_EXCHANGE, "topic", { durable: true });
  await targetChannel.assertExchange(MQ_RETRY_EXCHANGE, "topic", { durable: true });
  await targetChannel.assertExchange(MQ_DEAD_LETTER_EXCHANGE, "topic", { durable: true });

  for (const queueName of MQ_QUEUES) {
    const routingKey = MQ_ROUTING_KEYS[queueName];
    const retryQueue = retryQueueName(queueName);
    const deadLetterQueue = deadLetterQueueName(queueName);

    await targetChannel.assertQueue(queueName, {
      durable: true,
      deadLetterExchange: MQ_DEAD_LETTER_EXCHANGE,
      deadLetterRoutingKey: routingKey
    });
    await targetChannel.bindQueue(queueName, MQ_EXCHANGE, routingKey);

    await targetChannel.assertQueue(retryQueue, {
      durable: true,
      messageTtl: 5000,
      deadLetterExchange: MQ_EXCHANGE,
      deadLetterRoutingKey: routingKey
    });
    await targetChannel.bindQueue(retryQueue, MQ_RETRY_EXCHANGE, routingKey);

    await targetChannel.assertQueue(deadLetterQueue, { durable: true });
    await targetChannel.bindQueue(deadLetterQueue, MQ_DEAD_LETTER_EXCHANGE, routingKey);
  }
}

// Graceful shutdown closes MQ resources after in-flight publish or consume work completes.
export async function closeRabbitMq(): Promise<void> {
  if (channel) {
    await channel.close();
    channel = null;
  }

  if (connection) {
    await connection.close();
    connection = null;
  }
}
