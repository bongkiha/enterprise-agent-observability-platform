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
