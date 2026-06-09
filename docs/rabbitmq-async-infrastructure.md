# RabbitMQ Async Task Infrastructure

## Business Goal

RabbitMQ decouples hot API paths from trace persistence, tool-call audit, risk detection, quota ledger persistence, and billing provisioning. Every consumer must be idempotent and support retry, DLQ, and dead-letter persistence.

## Exchange Design

| Exchange | Type | Purpose |
| --- | --- | --- |
| `agent.events` | topic | Main business events |
| `agent.events.retry` | topic | Delayed retry routing |
| `agent.events.dlx` | topic | Dead-letter routing |

## Queue Design

| Main Queue | Routing Key | Retry Queue | DLQ |
| --- | --- | --- | --- |
| `agent.trace.persist.queue` | `agent.trace.persist` | `agent.trace.persist.queue.retry` | `agent.trace.persist.queue.dlq` |
| `agent.tool-call.audit.queue` | `agent.tool_call.audit` | `agent.tool-call.audit.queue.retry` | `agent.tool-call.audit.queue.dlq` |
| `agent.risk.detect.queue` | `agent.risk.detect` | `agent.risk.detect.queue.retry` | `agent.risk.detect.queue.dlq` |
| `agent.quota.ledger.queue` | `quota.ledger.persist` | `agent.quota.ledger.queue.retry` | `agent.quota.ledger.queue.dlq` |
| `billing.order.provision.queue` | `billing.order.provision` | `billing.order.provision.queue.retry` | `billing.order.provision.queue.dlq` |

Retry queues use TTL and dead-letter back to `agent.events`. Main queues dead-letter to `agent.events.dlx`.

## Data Model

### `dead_letter_message`

Stores messages that exceeded retry attempts:

- `id`
- `queue_name`
- `routing_key`
- `message_id`
- `payload`
- `failure_reason`
- `retry_count`
- `status`
- `created_at`

Indexes:

- `idx_dead_letter_message_queue_status(queue_name, status)`
- `idx_dead_letter_message_created_at(created_at)`
- `idx_dead_letter_message_message_id(message_id)`

## Consumer Rules

`MqConsumerBase` enforces:

1. Parse JSON payload.
2. Resolve `messageId`.
3. Skip if messageId was already processed.
4. Run business handler.
5. Mark message processed only after success.
6. On failure, publish to retry exchange while retry count is under limit.
7. After max retry, publish to DLX and persist `dead_letter_message`.
8. Always `ack` handled messages to avoid poison-message loops.

## Publisher Rules

`MqPublisher` publishes durable JSON messages to `agent.events` with required `messageId`. The quota module now publishes `quota.ledger.persist` through this shared publisher.

## Test Cases

Current Jest coverage:

- Successful consumer marks message idempotently and skips duplicate delivery.
- Failed message is routed to retry exchange before max retry.
- Failed message is routed to DLQ and persisted after max retry.

## Interview Explanation

The important design is that RabbitMQ does not guarantee exactly-once processing, so consumers must be idempotent. This infrastructure treats `messageId` as the idempotency key. A message is marked processed only after the business handler succeeds.

Retry is isolated through retry queues with TTL. Poison messages do not block the main queue forever because after max retry they are routed to DLQ and written into `dead_letter_message`, where an admin can inspect failure reason and requeue later.

