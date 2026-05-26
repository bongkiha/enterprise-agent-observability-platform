---
name: observability-devops
description: Use when implementing Docker Compose, Nginx reverse proxy, Prometheus metrics, Grafana dashboard, Pino logs, health checks, k6 pressure tests, database index optimization, and slow SQL troubleshooting.
---

# Observability DevOps Skill

## Goal

Implement enterprise deployment, monitoring, logging, pressure testing and troubleshooting capability.

## Required Infra

Docker Compose must include:

1. api-server
2. admin-web
3. PostgreSQL
4. Redis
5. RabbitMQ
6. Nginx
7. Prometheus
8. Grafana

## Nginx Rules

Nginx must support:

1. frontend static hosting
2. API reverse proxy
3. WebSocket proxy
4. upload size config
5. proxy timeout config
6. trusted proxy headers
7. gzip or compression when appropriate

## Prometheus Metrics

Collect:

1. HTTP request count
2. HTTP latency
3. HTTP error count
4. auth failure count
5. quota deduction success/failure
6. MQ publish failure
7. MQ consumer failure
8. dead letter count
9. Redis connection status
10. PostgreSQL query latency
11. Agent task count
12. Agent task failure rate
13. risk event count
14. edge node online count

## Grafana Dashboard

Dashboard panels:

1. API QPS
2. API p95 latency
3. API error rate
4. Agent task success rate
5. quota remaining trend
6. quota deduction failure rate
7. RabbitMQ queue depth
8. dead letter count
9. Redis health
10. PostgreSQL slow query count
11. edge node online rate
12. risk event trend

## Pino Logging

Every important log must include:

1. requestId
2. tenantId if available
3. userId if available
4. module
5. action
6. result
7. latency
8. error stack when failed

## k6 Tests

Add pressure tests for:

1. login
2. Agent task create
3. quota deduction
4. Agent trace query
5. billing order create
6. approval list query

## Database Optimization

When creating tables:

1. Add indexes for query fields.
2. Add composite indexes for tenantId + createdAt.
3. Add indexes for status fields.
4. Avoid unbounded queries.
5. Add pagination.
6. Explain slow SQL with EXPLAIN ANALYZE.

## Codex Output Requirement

After implementation, report:

1. Services added
2. Ports
3. Env vars
4. Metrics exposed
5. Dashboard panels
6. k6 script usage
7. Troubleshooting checklist
8. Interview explanation
