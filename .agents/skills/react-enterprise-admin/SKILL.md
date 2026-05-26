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
