# Tenant Quota Deduction

## Business Goal

Tenant quota controls AI Agent invocation cost. Redis handles high-concurrency hot deduction, PostgreSQL remains the final source of truth, and RabbitMQ carries `quota.ledger.persist` events for asynchronous ledger persistence.

## Data Model

### `tenant_quota`

Stores the final tenant quota snapshot.

Indexes:

- `uk_tenant_quota_tenant(tenant_id)`
- `idx_tenant_quota_remaining(remaining_quota)`

### `tenant_quota_ledger`

Stores idempotent quota ledger records.

Indexes:

- `uk_tenant_quota_ledger_request(request_id)`
- `idx_tenant_quota_ledger_tenant_created_at(tenant_id, created_at)`
- `idx_tenant_quota_ledger_agent_created_at(tenant_id, agent_id, created_at)`

### `quota_reconciliation_log`

Records Redis/PostgreSQL quota mismatches, rollback operations, and manual sync actions.

Indexes:

- `idx_quota_reconciliation_tenant_status(tenant_id, status)`
- `idx_quota_reconciliation_created_at(created_at)`

## APIs

| Method | Path | Description |
| --- | --- | --- |
| POST | `/api/quota/deduct` | Atomically deduct tenant quota in Redis and publish ledger event |
| GET | `/api/quota/tenants/:tenantId` | Query tenant quota snapshot from PostgreSQL |
| POST | `/api/billing/orders` | Create a tenant quota package order and reserve `quota_activity` stock |
| POST | `/api/billing/orders/:orderId/payments/mock` | Initiate a mock enterprise payment |
| POST | `/api/billing/payments/callback` | Receive idempotent mock payment callback |
| GET | `/api/quota/reconciliation-logs` | Search consistency exception logs with pagination and filters |
| POST | `/api/quota/reconcile` | Manually run quota reconciliation or sync one side to the other |
| POST | `/api/quota/rollback` | Manually roll back deducted quota by requestId |
| POST | `/api/quota/reconciliation-logs/:id/handle` | Mark a reconciliation exception as fixed or ignored |

### Billing API Payloads

Create order:

```json
{
  "activityId": "uuid",
  "quantity": 1,
  "timeoutMinutes": 15
}
```

Mock payment callback:

```json
{
  "provider": "mock-pay",
  "callbackEventId": "provider-event-id",
  "orderNo": "BO...",
  "providerPaymentNo": "PAY...",
  "status": "SUCCESS",
  "amountCents": 9900,
  "paidAt": "2026-05-27T15:00:00.000Z"
}
```

## Redis Keys

```text
quota:tenant:{tenantId}:remaining
quota:tenant:{tenantId}:used
quota:agent:{agentId}:daily_limit
quota:agent:{tenantId}:{agentId}:{yyyyMMdd}:used
quota:deduct:record:{requestId}
quota:rollback:record:{requestId}
```

## Lua Script Behavior

The Lua script executes as one atomic Redis command:

1. Check `quota:deduct:record:{requestId}` for idempotency.
2. Read `quota:tenant:{tenantId}:remaining`.
3. Reject if remaining quota is less than requested amount.
4. Read agent daily used and daily limit.
5. Reject if the deduction would exceed the agent daily limit.
6. `DECRBY` tenant remaining quota.
7. `INCRBY` tenant used quota.
8. `INCRBY` agent daily used quota.
9. Write request marker with TTL.
10. Return structured result code and counters.

Result codes:

```text
SUCCESS
DUPLICATE
INSUFFICIENT_QUOTA
AGENT_DAILY_LIMIT_EXCEEDED
```

## MQ Event

Successful deduction publishes:

```text
quota.ledger.persist
```

Successful payment callback publishes:

```text
billing.order.provision
```

Manual or compensation rollback publishes:

```text
quota.rollback
```

Exchange:

```text
agent.events
```

The event carries tenant, agent, task, requestId, amount, remainingAfter, usedAfter, and occurredAt. A future idempotent consumer will persist `tenant_quota_ledger` and reconcile PostgreSQL snapshots.

## Consistency Flow

1. API validates tenant, agent, amount, and requestId.
2. Redis Lua performs atomic idempotency and quota checks.
3. Success publishes `quota.ledger.persist`.
4. Audit log records deduction.
5. PostgreSQL ledger persistence is asynchronous.
6. BullMQ reconciliation should compare Redis hot counters against PostgreSQL final state.

## Rollback and Reconciliation Flow

1. Manual rollback calls `POST /api/quota/rollback` with tenant, agent, amount, requestId, and reason.
2. Redis writes `quota:rollback:record:{requestId}` first to make rollback idempotent, then increments tenant remaining quota and decrements tenant used quota.
3. PostgreSQL updates `tenant_quota` and writes `tenant_quota_ledger` with `type = ROLLBACK`.
4. The service publishes `quota.rollback` and writes a `quota_reconciliation_log` row with the Redis/PostgreSQL result.
5. BullMQ schedules a repeated `quota.reconcile` job on the `quota-reconciliation` queue every five minutes.
6. Reconciliation reads Redis `quota:tenant:{tenantId}:remaining` and `quota:tenant:{tenantId}:used`, compares them with PostgreSQL `tenant_quota`.
7. Any mismatch writes `quota_reconciliation_log` as `OPEN`.
8. Operators can run check-only, sync Redis to PostgreSQL, sync PostgreSQL to Redis, or mark exception logs as fixed/ignored.

Manual reconciliation modes:

```text
CHECK_ONLY
SYNC_REDIS_TO_POSTGRES
SYNC_POSTGRES_TO_REDIS
```

## Billing Order Flow

1. `POST /api/billing/orders` validates the quota package activity, reserves `quota_activity.available_stock`, creates `billing_order`, and writes `billing_order_state_log`.
2. The order starts as `PENDING_PAY` and a BullMQ delayed job is scheduled in `billing-order-timeout`.
3. `POST /api/billing/orders/:orderId/payments/mock` creates a `payment_record` with a mock provider payment number.
4. `POST /api/billing/payments/callback` inserts `payment_callback_log` with a unique `(provider, callback_event_id)` idempotency key.
5. The first successful callback moves the order from `PENDING_PAY` to `PAID`, writes a state log, sends WebSocket `billing.order.status.changed`, and publishes `billing.order.provision`.
6. Duplicate callbacks return success without another state transition or MQ publish.
7. The timeout worker only cancels expired `PENDING_PAY` orders; paid orders are ignored. Cancellation rolls back reserved package stock.

## Billing Data Model

### `quota_activity`

Limited enterprise quota package campaign. It stores package quota amount, unit price, sale window, total stock, available stock, and online status.

### `billing_order`

Tenant package purchase order. It stores tenant, user, activity, order number, amount, quota amount, payment timeout, and lifecycle status.

### `billing_order_state_log`

Immutable state transition log. Every order state change records from/to status, operator, reason, requestId, and metadata.

### `payment_record`

Provider payment attempt and final payment status. Mock payment initiation writes an `INITIATED` record; successful callbacks upsert `SUCCESS`.

### `payment_callback_log`

Payment callback audit and idempotency table. The unique `(provider, callback_event_id)` constraint prevents duplicate callback processing.

## Billing State Machine

Allowed transitions:

```text
CREATED -> PENDING_PAY | CANCELLED
PENDING_PAY -> PAID | CANCELLED
PAID -> PROVISIONING | REFUNDING
PROVISIONING -> PROVISIONED | PROVISION_FAILED
PROVISIONED -> REFUNDING
PROVISION_FAILED -> REFUNDING
REFUNDING -> REFUNDED
```

Terminal states:

```text
CANCELLED
REFUNDED
```

## Tests

Current Jest coverage:

- Concurrent deduction cannot oversell remaining quota.
- Duplicate requestId does not deduct twice.
- Agent daily limit blocks overuse.
- Billing order state machine rejects illegal transitions.
- Payment callbacks are idempotent and publish `billing.order.provision` once.
- Timeout cancellation cancels only expired pending orders and does not cancel paid orders.
- Quota rollback updates Redis and PostgreSQL idempotently.
- Quota reconciliation detects Redis/PostgreSQL mismatch and can sync Redis counters to PostgreSQL.

## Interview Explanation

The key design is to keep check and deduction inside one Redis Lua script. If remaining quota check, agent daily-limit check, and counter updates were separate commands, concurrent requests could oversell quota. The requestId marker gives idempotency, so retries from clients or MQ do not charge twice.

Redis is the hot path for concurrency. PostgreSQL is the final source of truth. RabbitMQ decouples the user-facing deduction latency from ledger persistence, and reconciliation jobs close the consistency loop.

For billing, `payment_callback_log` is the idempotency boundary because payment providers retry callbacks aggressively. The order update and callback insert happen in one transaction, so a callback cannot mark an order paid without leaving an audit record. BullMQ timeout cancellation re-checks the current database status before cancelling; this prevents a delayed timeout job from cancelling a paid order during payment race conditions.

For reconciliation, Redis is the fast counter used by online Agent execution, while PostgreSQL `tenant_quota` is the final financial record. The reconciliation job is deliberately asynchronous: it does not slow down quota deduction, but it continuously detects drift caused by MQ failure, manual repair, Redis recovery, or partial rollback. Every mismatch is durable in `quota_reconciliation_log`, so operations teams can filter by tenant/status/type, decide the source of truth, and leave an audit trail for manual handling.
