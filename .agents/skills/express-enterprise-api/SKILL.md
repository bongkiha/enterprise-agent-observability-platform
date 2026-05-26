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
