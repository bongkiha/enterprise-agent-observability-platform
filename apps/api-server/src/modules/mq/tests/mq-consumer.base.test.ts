import type { ConsumeMessage } from "amqplib";
import {
  InMemoryIdempotencyStore,
  MqConsumerBase,
  type MqMessageContext
} from "../mq-consumer.base";
import { MQ_DEAD_LETTER_EXCHANGE, MQ_RETRY_EXCHANGE } from "../mq.constants";

class TestConsumer extends MqConsumerBase<Record<string, unknown>> {
  handled: string[] = [];
  shouldFail = false;

  protected async handle(context: MqMessageContext<Record<string, unknown>>): Promise<void> {
    this.handled.push(context.messageId);
    if (this.shouldFail) {
      throw new Error("boom");
    }
  }
}

describe("MqConsumerBase", () => {
  it("marks successful messages idempotently and skips duplicates", async () => {
    const store = new InMemoryIdempotencyStore();
    const consumer = new TestConsumer({ queueName: "agent.trace.persist.queue", idempotencyStore: store });
    const channel = fakeChannel();
    const message = fakeMessage("msg-1", { traceId: "trace-1" });

    await consumer.consume(message, channel);
    await consumer.consume(message, channel);

    expect(consumer.handled).toEqual(["msg-1"]);
    expect(channel.ack).toHaveBeenCalledTimes(2);
  });

  it("publishes failed messages to retry exchange before max retry", async () => {
    const consumer = new TestConsumer({ queueName: "agent.trace.persist.queue", maxRetry: 3 });
    consumer.shouldFail = true;
    const channel = fakeChannel();

    await consumer.consume(fakeMessage("msg-2", { traceId: "trace-1" }), channel);

    expect(channel.publish).toHaveBeenCalledWith(
      MQ_RETRY_EXCHANGE,
      "agent.trace.persist",
      expect.any(Buffer),
      expect.objectContaining({
        messageId: "msg-2",
        headers: expect.objectContaining({ "x-retry-count": 1 })
      })
    );
    expect(channel.ack).toHaveBeenCalledTimes(1);
  });

  it("publishes failed messages to DLQ and persists dead-letter record after max retry", async () => {
    const deadLetterRepository = { save: jest.fn().mockResolvedValue({ id: "dlq-1" }) };
    const consumer = new TestConsumer({
      queueName: "agent.quota.ledger.queue",
      maxRetry: 3,
      deadLetterRepository: deadLetterRepository as never
    });
    consumer.shouldFail = true;
    const channel = fakeChannel();

    await consumer.consume(fakeMessage("msg-3", { requestId: "req-1" }, 3), channel);

    expect(channel.publish).toHaveBeenCalledWith(
      MQ_DEAD_LETTER_EXCHANGE,
      "quota.ledger.persist",
      expect.any(Buffer),
      expect.objectContaining({
        messageId: "msg-3",
        headers: expect.objectContaining({ "x-retry-count": 4 })
      })
    );
    expect(deadLetterRepository.save).toHaveBeenCalledWith(
      expect.objectContaining({
        queueName: "agent.quota.ledger.queue.dlq",
        messageId: "msg-3",
        retryCount: 4
      })
    );
  });
});

function fakeChannel() {
  return {
    ack: jest.fn(),
    nack: jest.fn(),
    publish: jest.fn()
  };
}

function fakeMessage(
  messageId: string,
  payload: Record<string, unknown>,
  retryCount = 0
): ConsumeMessage {
  return {
    content: Buffer.from(JSON.stringify(payload)),
    fields: {
      consumerTag: "consumer",
      deliveryTag: 1,
      redelivered: false,
      exchange: "agent.events",
      routingKey: "agent.trace.persist"
    },
    properties: {
      messageId,
      contentType: "application/json",
      headers: { "x-retry-count": retryCount },
      contentEncoding: undefined,
      deliveryMode: undefined,
      priority: undefined,
      correlationId: undefined,
      replyTo: undefined,
      expiration: undefined,
      timestamp: undefined,
      type: undefined,
      userId: undefined,
      appId: undefined,
      clusterId: undefined
    }
  };
}

