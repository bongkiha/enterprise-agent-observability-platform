export const MQ_EXCHANGE = "agent.events";
export const MQ_RETRY_EXCHANGE = "agent.events.retry";
export const MQ_DEAD_LETTER_EXCHANGE = "agent.events.dlx";

export const MQ_QUEUES = [
  "agent.trace.persist.queue",
  "agent.tool-call.audit.queue",
  "agent.risk.detect.queue",
  "agent.quota.ledger.queue",
  "agent.quota.rollback.queue",
  "billing.order.provision.queue",
  "chat.message.persist.queue"
] as const;

export type MqQueueName = (typeof MQ_QUEUES)[number];

export const MQ_ROUTING_KEYS: Record<MqQueueName, string> = {
  "agent.trace.persist.queue": "agent.trace.persist",
  "agent.tool-call.audit.queue": "agent.tool_call.audit",
  "agent.risk.detect.queue": "agent.risk.detect",
  "agent.quota.ledger.queue": "quota.ledger.persist",
  "agent.quota.rollback.queue": "quota.rollback",
  "billing.order.provision.queue": "billing.order.provision",
  "chat.message.persist.queue": "chat.message.persist"
};

export function retryQueueName(queueName: MqQueueName): string {
  return `${queueName}.retry`;
}

export function deadLetterQueueName(queueName: MqQueueName): string {
  return `${queueName}.dlq`;
}
