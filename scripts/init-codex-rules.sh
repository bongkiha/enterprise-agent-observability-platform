#!/usr/bin/env bash

# 作用：
# 1. 生成项目根目录 AGENTS.md
# 2. 生成 Codex 仓库级 Skills
# 3. 让 Codex 后续开发时自动遵守项目架构、代码规范、测试规范和面试输出规范

set -e

mkdir -p .agents/skills/agent-governance-architect
mkdir -p .agents/skills/express-enterprise-api
mkdir -p .agents/skills/react-enterprise-admin
mkdir -p .agents/skills/quota-billing-consistency
mkdir -p .agents/skills/security-risk-audit
mkdir -p .agents/skills/mobile-offline-approval
mkdir -p .agents/skills/observability-devops

cat > AGENTS.md <<'EOF'
# AGENTS.md

## Project Name

Enterprise AI Agent Runtime Observability, Behavior Audit and Quota Billing Platform

## Project Positioning

This project is an enterprise-grade platform for AI Agent governance, runtime observability, tool-call auditing, sensitive data protection, quota billing, risk approval, edge Agent node monitoring, security ticket workflow, and data feedback loop.

The system must look like a real enterprise project, not a demo CRUD app.

## Core Business Domain

The project includes:

1. AI Agent registration and version management
2. Agent task runtime state machine
3. Agent trace, span and tool-call audit
4. Sensitive data detection and risk event logging
5. Tenant quota package and SaaS billing
6. Redis Lua atomic quota deduction
7. RabbitMQ async trace persistence and quota ledger persistence
8. Payment order state machine
9. Payment timeout cancellation
10. Quota rollback and eventual consistency reconciliation
11. High-risk tool-call approval workflow
12. IP risk control and device fingerprint
13. Blacklist, graylist, rate limiting and degradation
14. Security event ticket workflow
15. 1-to-1 chat and multi-user security collaboration chat
16. Edge Agent node binding and metric monitoring
17. Android offline approval and retry upload
18. HarmonyOS ArkTS approval, collection, scan and card scenarios
19. Prometheus metrics and Grafana dashboard
20. Docker Compose and Nginx reverse proxy deployment

## Tech Stack

Frontend:
- React
- TypeScript
- Vite
- React Router
- Zustand
- Axios
- ECharts
- WebSocket

Backend:
- Express
- TypeScript
- PostgreSQL
- TypeORM
- Redis
- RabbitMQ
- BullMQ
- Pino
- JWT
- refresh token
- RBAC
- Jest
- k6
- Prometheus
- Grafana
- Docker
- Nginx

Mobile:
- Android Kotlin
- MVVM
- Repository
- UseCase
- Retrofit
- OkHttp
- Room
- DataStore
- WorkManager
- Flow
- Coroutine

HarmonyOS:
- ArkTS
- Navigation
- http request wrapper
- token management
- permission handling
- multi-device layout
- service card

## Repository Structure

Expected structure:

apps/admin-web
apps/api-server
apps/android-app
apps/harmony-app
apps/edge-agent-simulator
packages/shared-types
packages/request-sdk
packages/auth-utils
packages/trace-schema
infra

## General Coding Rules

1. Use TypeScript for frontend, backend and shared packages.
2. Use clear module boundaries.
3. Do not put business logic directly in controllers.
4. Backend modules must follow router/controller/service/repository/entity/dto structure.
5. Frontend modules must follow api/components/hooks/pages/store/types structure.
6. Every important function must include comments explaining business intent.
7. Every public API must return unified response shape.
8. Every protected API must check JWT.
9. Every admin API must check RBAC permission.
10. Every important business operation must write audit logs.
11. Every state transition must be validated by a state machine.
12. Every MQ consumer must be idempotent.
13. Every quota deduction must have a requestId for idempotency.
14. Redis Lua must be used for atomic quota deduction.
15. Do not expose secrets, tokens, payment keys or private credentials.
16. Do not hardcode environment-specific config.
17. Add tests for critical business logic.
18. Update README or docs when adding important modules.
19. After each task, report changed files, commands, tests, risks and interview explanation.
20. Do not delete existing code unless explicitly asked.

## Backend Rules

Backend root: apps/api-server

Module pattern:

src/modules/{module}
├── {module}.router.ts
├── {module}.controller.ts
├── {module}.service.ts
├── {module}.repository.ts
├── dto
├── entities
├── enums
├── guards
└── tests

Required backend concerns:

1. Config module
2. TypeORM datasource
3. Redis provider
4. RabbitMQ provider
5. BullMQ scheduler
6. Pino logger
7. Global error handler
8. Unified response middleware
9. Validation middleware
10. Auth middleware
11. RBAC middleware
12. Audit log middleware
13. Prometheus metrics middleware

Do not implement business logic inside Express route handlers.

## Frontend Rules

Frontend root: apps/admin-web

Feature pattern:

src/features/{feature}
├── api
├── components
├── hooks
├── pages
├── store
├── types
└── utils

Required frontend concerns:

1. Vite environment variables
2. Path alias
3. Axios request wrapper
4. access token injection
5. refresh token automatic renewal
6. request retry
7. duplicate submit prevention
8. unified error handling
9. route guards
10. RBAC menu rendering
11. button-level permission rendering
12. table search, pagination and filters
13. modal create/edit/delete flow
14. ECharts dashboard
15. WebSocket notification and task status update

## Quota and Billing Rules

Business replacement rules:

1. "Seckill stock" means limited AI quota package inventory.
2. "Order" means tenant package purchase order.
3. "Payment timeout cancellation" means unpaid billing order timeout cancellation.
4. "Stock rollback" means quota package stock rollback or quota rollback.
5. "Order status push" means WebSocket push for billing order and Agent task state.

Required consistency design:

1. Redis stores activity stock and tenant quota hot data.
2. PostgreSQL is the final source of truth.
3. Redis Lua deducts quota atomically.
4. RabbitMQ persists quota ledger asynchronously.
5. BullMQ periodically reconciles Redis and PostgreSQL.
6. Dead letters must support manual requeue.
7. Consumers must be idempotent.

## Agent Runtime Rules

Agent task status:

- CREATED
- RUNNING
- TOOL_CALLING
- WAITING_APPROVAL
- APPROVED
- COMPLETED
- FAILED
- BLOCKED
- REJECTED
- CANCELLED

Every transition must:

1. Validate current state
2. Write state log
3. Emit WebSocket event
4. Optionally emit MQ event
5. Write audit log

## Security Rules

Must support:

1. IP risk control
2. Device fingerprint
3. Blacklist
4. Graylist
5. Rate limiting
6. Degradation
7. Sensitive data hit logs
8. Risk rules
9. Risk events
10. Approval workflow
11. Security ticket workflow

Never trust X-Forwarded-For unless trusted proxy is configured.

## Testing Rules

Required tests:

1. Unit tests for state machines
2. Unit tests for Redis Lua quota deduction wrapper
3. Integration tests for auth and RBAC
4. Integration tests for billing order state flow
5. Integration tests for MQ consumers
6. Concurrent tests for quota deduction
7. k6 scripts for API pressure testing

## Deployment Rules

Infra must include:

1. Docker Compose
2. PostgreSQL
3. Redis
4. RabbitMQ
5. Nginx
6. Prometheus
7. Grafana
8. API service
9. Admin web service

## Output Rules For Codex

After every task, output:

1. Summary
2. Changed files
3. Run commands
4. Test commands
5. Important implementation details
6. Risks and TODOs
7. Interview explanation
8. Next recommended task

## Interview Orientation

For every important module, explain:

1. Why the module exists
2. What enterprise problem it solves
3. How data flows
4. How consistency is guaranteed
5. How security is enforced
6. How to monitor it
7. What interviewer may ask
EOF

cat > .agents/skills/agent-governance-architect/SKILL.md <<'EOF'
---
name: agent-governance-architect
description: Use when designing AI Agent governance, runtime observability, trace, span, tool-call audit, approval flow, risk events, edge Agent monitoring, and enterprise AI data closed-loop features.
---

# Agent Governance Architect Skill

## Goal

Design enterprise-grade AI Agent governance modules with clear business boundaries, strong auditability, and interview-ready architecture.

## Trigger Tasks

Use this skill when the task mentions:

- Agent runtime
- Agent trace
- Agent span
- Tool call audit
- AI governance
- Sensitive data
- Risk event
- Approval workflow
- Edge Agent node
- Agent observability
- Agent behavior audit

## Required Design Output

For every Agent governance module, produce:

1. Business goal
2. User roles
3. Data model
4. API list
5. State machine if applicable
6. MQ events if applicable
7. WebSocket events if applicable
8. Risk and security design
9. Monitoring metrics
10. Interview explanation

## Core Domain Model

Recommended tables:

- agent
- agent_version
- agent_task
- agent_task_state_log
- agent_trace
- agent_trace_span
- agent_tool_call
- agent_runtime_log
- tool_registry
- tool_permission
- tool_risk_rule
- risk_event
- approval_task
- approval_record
- edge_node
- edge_node_metric

## Agent Task State Machine

Allowed states:

- CREATED
- RUNNING
- TOOL_CALLING
- WAITING_APPROVAL
- APPROVED
- COMPLETED
- FAILED
- BLOCKED
- REJECTED
- CANCELLED

Rules:

1. Do not update status directly.
2. Use a state machine service.
3. Validate transitions.
4. Write state logs.
5. Emit WebSocket events.
6. Write audit logs.
7. Emit MQ events for async processing.

## Tool Call Audit Requirements

Every tool call must record:

1. tenantId
2. agentId
3. taskId
4. traceId
5. toolName
6. inputDigest
7. outputDigest
8. latencyMs
9. status
10. riskLevel
11. sensitiveDataHit
12. operatorId
13. createdAt

Do not store raw secrets or sensitive raw data unless explicitly required and encrypted.

## Risk Approval Rules

High-risk tool calls must enter approval when:

1. tool risk level is HIGH
2. sensitive data is detected
3. tenant quota abnormality occurs
4. IP or device fingerprint is suspicious
5. user role does not have direct execution permission

## Data Closed Loop

Every Agent execution should feed governance:

1. Trace data goes to observability.
2. Tool call data goes to audit.
3. Risk events go to approval.
4. Rejected events improve risk rules.
5. Failed traces create engineering tickets.
6. Quota ledger goes to billing analysis.
7. Edge node metrics go to operations dashboard.

## Codex Output Requirement

When implementing, include:

1. Changed files
2. Main business flow
3. API examples
4. State transition explanation
5. Test cases
6. Interview explanation
EOF

cat > .agents/skills/express-enterprise-api/SKILL.md <<'EOF'
---
name: express-enterprise-api
description: Use when implementing Express + TypeScript backend modules with TypeORM, PostgreSQL, Redis, RabbitMQ, BullMQ, JWT, refresh token, RBAC, Pino, Jest, and enterprise error handling.
---

# Express Enterprise API Skill

## Goal

Implement production-style Express backend modules for the AI Agent governance and quota billing platform.

## Module Structure

Each backend module must follow:

src/modules/{module}
├── {module}.router.ts
├── {module}.controller.ts
├── {module}.service.ts
├── {module}.repository.ts
├── dto
├── entities
├── enums
├── guards
└── tests

## Required Backend Standards

1. Controllers only parse request and return response.
2. Services contain business logic.
3. Repositories encapsulate TypeORM queries.
4. DTOs validate request parameters.
5. Entities must include indexes.
6. Use unified response format.
7. Use global error handling.
8. Use Pino for structured logs.
9. Use JWT auth middleware.
10. Use RBAC permission middleware.
11. Use audit log middleware for important operations.
12. Use Prometheus metrics for critical APIs.

## Unified Response Shape

Return:

{
  "code": 0,
  "message": "success",
  "data": {},
  "requestId": "string"
}

Error response:

{
  "code": "AUTH_401",
  "message": "Unauthorized",
  "requestId": "string"
}

## Auth Requirements

Implement:

1. user register
2. password login
3. email code login
4. SMS code login
5. QR login session
6. access token
7. refresh token
8. refresh token rotation
9. logout
10. token blacklist or refresh token invalidation

## RBAC Requirements

Support:

1. user
2. role
3. permission
4. menu
5. button permission
6. API permission
7. tenant-level isolation

## MQ Requirements

Every RabbitMQ consumer must:

1. be idempotent
2. catch and log errors
3. support retry queue
4. support dead letter queue
5. expose metrics
6. write failure reason

## BullMQ Requirements

Use BullMQ for:

1. billing order timeout cancellation
2. quota consistency reconciliation
3. audit report generation
4. edge node offline detection
5. risk event delayed review

## Testing Requirements

Add tests for:

1. state machines
2. auth flow
3. RBAC guard
4. quota deduction
5. MQ consumer idempotency
6. API integration cases

## Codex Output Requirement

After implementation, report:

1. Changed files
2. New APIs
3. Data model
4. Commands to run
5. Tests added
6. Risks
7. Interview explanation
EOF

cat > .agents/skills/react-enterprise-admin/SKILL.md <<'EOF'
---
name: react-enterprise-admin
description: Use when implementing React + TypeScript + Vite admin features including routing, RBAC rendering, Axios wrapper, tables, forms, ECharts, WebSocket notification, and enterprise frontend structure.
---

# React Enterprise Admin Skill

## Goal

Build enterprise-grade React admin pages for the AI Agent governance and quota billing platform.

## Frontend Stack

- React
- TypeScript
- Vite
- React Router
- Zustand
- Axios
- ECharts
- WebSocket

## Feature Structure

Each feature must follow:

src/features/{feature}
├── api
├── components
├── hooks
├── pages
├── store
├── types
└── utils

## Required Frontend Infrastructure

Implement or reuse:

1. Vite environment variables
2. path alias
3. axios request wrapper
4. access token injection
5. refresh token auto renewal
6. request retry
7. duplicate submit prevention
8. unified error code handling
9. route guard
10. permission guard
11. dynamic menu rendering
12. button permission rendering
13. WebSocket client
14. notification center

## Page Requirements

For management pages, include:

1. search form
2. table
3. pagination
4. filters
5. create modal
6. edit modal
7. delete confirmation
8. detail drawer or detail page
9. loading state
10. error state
11. empty state

## Important Pages

Implement according to task scope:

1. Dashboard
2. Agent management
3. Agent task list
4. Agent trace detail
5. Tool call audit
6. Risk events
7. Approval center
8. Quota package activity
9. Billing order
10. Quota ledger
11. Security ticket
12. Chat collaboration
13. Edge node management
14. Device fingerprint
15. IP risk control
16. Blacklist and graylist
17. Dead letter messages
18. System monitor
19. RBAC management

## TypeScript Rules

1. Define API request and response types.
2. Use generics in request wrapper.
3. Avoid any unless unavoidable.
4. Keep business types in feature/types.
5. Shared types should be moved to packages/shared-types when reused.

## WebSocket Rules

Use WebSocket for:

1. Agent task status
2. Billing order status
3. Approval message
4. Security risk notification
5. MQ dead letter alert
6. Edge node online/offline alert

## ECharts Dashboard

Dashboard should include:

1. Agent call count
2. Token consumption
3. Task success rate
4. Risk event trend
5. Quota remaining trend
6. Billing conversion
7. Dead letter count
8. Edge node online rate
9. API latency
10. MQ backlog

## Codex Output Requirement

After implementation, report:

1. Changed files
2. Page route
3. Components created
4. API types
5. How to test
6. Interview explanation
EOF

cat > .agents/skills/quota-billing-consistency/SKILL.md <<'EOF'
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
EOF

cat > .agents/skills/security-risk-audit/SKILL.md <<'EOF'
---
name: security-risk-audit
description: Use when implementing enterprise security features such as IP risk control, device fingerprint, blacklist, graylist, rate limiting, degradation, sensitive data hit logs, audit logs, approval, and security tickets.
---

# Security Risk Audit Skill

## Goal

Build enterprise security and digital trust capabilities for AI Agent governance.

## Security Features

Must support:

1. IP risk control
2. device fingerprint
3. blacklist
4. graylist
5. rate limiting
6. degradation
7. sensitive data detection
8. tool-call risk rules
9. high-risk approval
10. audit log
11. security ticket workflow

## IP Risk Rules

Track:

1. real client IP
2. trusted proxy config
3. user agent
4. ASN if available
5. ISP if available
6. country/region if available
7. request frequency
8. abnormal login
9. abnormal Agent task execution

Do not blindly trust X-Forwarded-For.

## Device Fingerprint

Store:

1. fingerprintId
2. tenantId
3. userId
4. platform
5. device model
6. OS version
7. app version
8. browser fingerprint for web
9. firstSeenAt
10. lastSeenAt
11. riskLevel

## Blacklist and Graylist

Blacklist should block directly.
Graylist should trigger:

1. stronger rate limit
2. additional approval
3. CAPTCHA or secondary verification
4. lower quota priority
5. risk event logging

## Rate Limiting

Limit by:

1. tenant
2. user
3. IP
4. device
5. Agent
6. tool
7. API path

Use Redis counters and sliding window or fixed window depending on task requirement.

## Audit Log Requirements

Audit logs must include:

1. operatorId
2. tenantId
3. action
4. resourceType
5. resourceId
6. beforeSnapshot when needed
7. afterSnapshot when needed
8. ip
9. deviceFingerprint
10. result
11. requestId
12. createdAt

## Security Ticket Workflow

Ticket states:

- OPEN
- ASSIGNED
- PROCESSING
- WAITING_REVIEW
- REJECTED
- ESCALATED
- CLOSED

Every ticket must have:

1. source risk event
2. assignee
3. priority
4. status
5. operation log
6. attachments
7. comments or chat conversation

## Codex Output Requirement

After implementation, report:

1. Security rule
2. Data model
3. Middleware or guard
4. Redis key design
5. Test cases
6. Risk analysis
7. Interview explanation
EOF

cat > .agents/skills/mobile-offline-approval/SKILL.md <<'EOF'
---
name: mobile-offline-approval
description: Use when implementing Android Kotlin or HarmonyOS ArkTS mobile approval, offline draft, WorkManager retry, Room local queue, DataStore token, device binding, scan, camera, location, NFC, Bluetooth, and weak network handling.
---

# Mobile Offline Approval Skill

## Goal

Implement enterprise mobile approval and edge node operations for Android Kotlin and HarmonyOS ArkTS.

## Android Positioning

Android app is not a consumer app.
It is an enterprise security approval and edge node operation app.

Core features:

1. login and token renewal
2. high-risk Agent call approval
3. security ticket handling
4. risk push notification
5. scan to bind edge node
6. photo evidence upload
7. location upload
8. offline approval draft
9. WorkManager retry upload
10. Room local queue
11. DataStore token storage
12. weak network handling

## Android Architecture

Use:

1. MVVM
2. Repository
3. UseCase
4. Retrofit
5. OkHttp interceptor
6. Coroutine
7. Flow
8. Room
9. DataStore
10. WorkManager

## Android Package Structure

app/src/main/java/.../
├── data
│   ├── local
│   ├── remote
│   ├── repository
│   └── mapper
├── domain
│   ├── model
│   ├── repository
│   └── usecase
├── presentation
│   ├── approval
│   ├── ticket
│   ├── edge
│   └── auth
└── core

## HarmonyOS Positioning

HarmonyOS app is a multi-device approval, collection, scan and service-card client.

Core features:

1. login
2. approval list
3. approval detail
4. risk event detail
5. ticket processing
6. scan to bind device
7. file and image upload
8. offline draft
9. edge node status
10. service card for pending approvals

## HarmonyOS Rules

Use:

1. ArkTS type constraints
2. componentized UI
3. Navigation route stack
4. route params
5. http wrapper
6. token management
7. camera permission
8. file permission
9. location permission
10. phone, tablet, wearable and service card adaptation

## Offline Rules

Offline task must include:

1. local id
2. server id if exists
3. business type
4. payload
5. attachment refs
6. retry count
7. status
8. last error
9. createdAt
10. updatedAt

Statuses:

- DRAFT
- PENDING_UPLOAD
- UPLOADING
- UPLOADED
- FAILED

## Codex Output Requirement

After implementation, report:

1. Mobile architecture
2. Data flow
3. Offline queue design
4. Token renewal design
5. Permission handling
6. Weak network strategy
7. Interview explanation
EOF

cat > .agents/skills/observability-devops/SKILL.md <<'EOF'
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
EOF

echo "AGENTS.md and Codex skills generated successfully."