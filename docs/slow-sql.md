# Slow SQL Troubleshooting

This project uses PostgreSQL as the final source of truth. Slow SQL troubleshooting should start from a concrete endpoint, requestId, tenantId and time window.

## Checklist

1. Find the request in Pino logs by `requestId`.
2. Check Prometheus metrics for `agent_governance_http_request_duration_seconds` p95 spikes.
3. Identify the table and query path from the service/repository method.
4. Run `EXPLAIN (ANALYZE, BUFFERS)` on the exact SQL with realistic tenant and status filters.
5. Confirm the query is bounded by `tenant_id`, `status` and/or `created_at`.
6. Add or adjust a composite index only when it matches a real query predicate and sort order.
7. Re-run `EXPLAIN (ANALYZE, BUFFERS)` and compare rows scanned, buffers read and total time.

## Common Queries

Agent task list:

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT *
FROM agent_task
WHERE tenant_id = '00000000-0000-0000-0000-000000000001'
  AND status = 'RUNNING'
ORDER BY created_at DESC
LIMIT 20;
```

Billing order list:

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT *
FROM billing_order
WHERE tenant_id = '00000000-0000-0000-0000-000000000001'
ORDER BY created_at DESC
LIMIT 20;
```

Approval center:

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT *
FROM approval_task
WHERE tenant_id = '00000000-0000-0000-0000-000000000001'
  AND status = 'PENDING'
ORDER BY created_at DESC
LIMIT 20;
```

Edge node metrics:

```sql
EXPLAIN (ANALYZE, BUFFERS)
SELECT *
FROM edge_node_metric
WHERE tenant_id = '00000000-0000-0000-0000-000000000001'
  AND reported_at >= now() - interval '1 hour'
ORDER BY reported_at DESC
LIMIT 200;
```

## Indexing Rules

- Prefer composite indexes matching tenant isolation first, then status/filter, then time sort.
- Avoid adding single-column indexes when an existing composite index already covers the query.
- Do not optimize unbounded admin exports first; require pagination or async export.
- Watch write-heavy tables such as `edge_node_metric`, `agent_trace_span` and `tenant_quota_ledger`; every extra index increases write cost.

## Core Indexes Added

- `approval_task(tenant_id, created_at)`
- `security_ticket(tenant_id, created_at)`
- `billing_order(tenant_id, created_at)`
- `billing_order(tenant_id, user_id, created_at)`
- `payment_record(tenant_id, status)`
- `payment_record(tenant_id, created_at)`
- `quota_activity(tenant_id, created_at)`
- `file_asset(tenant_id, status, created_at)`
- `edge_node(tenant_id, created_at)`
- `blacklist(tenant_id, created_at)`
- `graylist(tenant_id, created_at)`
- `device_fingerprint(tenant_id, created_at)`
