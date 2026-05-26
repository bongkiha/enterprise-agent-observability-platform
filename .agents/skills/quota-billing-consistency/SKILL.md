---
name: quota-billing-consistency
description: Use when implementing quota package activity, Redis Lua quota deduction, tenant quota, billing order state machine, real payment integration, payment timeout cancellation, quota rollback, and eventual consistency reconciliation.
---

# Quota Billing Consistency Skill

## Goal

Implement high-concurrency quota deduction and SaaS billing consistency for AI Agent usage.

## Business Mapping

In this project:

- seckill activity = limited AI quota package activity
- stock = quota package stock
- order = tenant quota package purchase order
- payment = enterprise SaaS payment
- stock rollback = quota package stock rollback
- order timeout = unpaid billing order timeout cancellation
- inventory consistency = Redis activity stock and PostgreSQL package stock consistency
- order status push = billing order WebSocket status push

## Core Tables

Recommended tables:

- tenant_package
- tenant_quota
- tenant_quota_ledger
- quota_activity
- quota_activity_stock
- billing_order
- payment_record
- payment_callback_log
- quota_reconciliation_log

## Redis Key Design

Use keys:

quota:tenant:{tenantId}:remaining
quota:tenant:{tenantId}:used
quota:agent:{agentId}:daily_limit
quota:activity:{activityId}:stock
quota:deduct:record:{requestId}
quota:order:{orderId}:lock

## Redis Lua Deduction Rules

Lua script must:

1. check idempotency by requestId
2. check tenant quota remaining
3. check agent daily limit
4. deduct tenant quota
5. increment used quota
6. write deduction marker
7. return structured result code

Never split check and deduction into multiple Redis commands.

## Billing Order State Machine

Allowed states:

- CREATED
- PENDING_PAY
- PAID
- PROVISIONING
- PROVISIONED
- CANCELLED
- PROVISION_FAILED
- REFUNDING
- REFUNDED

Rules:

1. Only valid transitions are allowed.
2. Every transition writes billing_order_state_log.
3. Payment callbacks must be idempotent.
4. Timeout cancellation must not cancel paid orders.
5. Provision failure must emit rollback event.
6. Order status changes must emit WebSocket events.

## MQ Events

Use events:

- billing.order.created
- billing.order.paid
- billing.order.timeout
- billing.order.provision
- billing.order.provisioned
- billing.order.provision_failed
- quota.ledger.persist
- quota.rollback
- quota.reconcile

## Consistency Strategy

1. Redis handles hot quota deduction.
2. PostgreSQL is final source of truth.
3. MQ persists quota ledger asynchronously.
4. BullMQ runs reconciliation jobs.
5. Failed MQ messages go to DLQ.
6. Admin can manually requeue DLQ messages.
7. Every consumer is idempotent.

## Testing Requirements

Add tests for:

1. concurrent quota deduction
2. duplicate requestId
3. insufficient quota
4. payment callback idempotency
5. timeout cancellation race condition
6. provision failure rollback
7. reconciliation mismatch

## Codex Output Requirement

After implementation, report:

1. Consistency flow
2. Redis keys
3. Lua script behavior
4. MQ events
5. State machine
6. Tests
7. Interview explanation
