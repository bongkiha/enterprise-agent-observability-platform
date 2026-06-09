# WebSocket Realtime Module

## Business Goal

The WebSocket module provides realtime delivery for Agent task state changes, billing order updates, and risk events. It lets the admin console react immediately to runtime events without polling.

## Backend Design

Provider:

- `apps/api-server/src/providers/websocket.provider.ts`

Capabilities:

- JWT authentication through `?token=...`.
- Tenant room delivery through `sendToTenant`.
- User room delivery through `sendToUser`.
- Business channels:
  - `agent-task`
  - `billing-order`
  - `risk-event`
- Risk broadcast through `broadcastRiskEvent`.
- Agent Task state-machine push through `broadcastAgentTaskStatusChanged`.

The WebSocket server is mounted on `/ws` and initialized from `server.ts` using the same HTTP server as Express.

## Event Types

```text
system.connected
agent.task.status.changed
billing.order.status.changed
risk.event.created
```

Agent task payload:

```json
{
  "type": "agent.task.status.changed",
  "channel": "agent-task",
  "tenantId": "tenant-1",
  "userId": "user-1",
  "payload": {
    "tenantId": "tenant-1",
    "userId": "user-1",
    "taskId": "task-1",
    "agentId": "agent-1",
    "status": "RUNNING"
  },
  "occurredAt": "2026-05-27T00:00:00.000Z"
}
```

## Frontend Design

Client:

- `apps/admin-web/src/shared/realtime/websocket.client.ts`

State:

- `apps/admin-web/src/shared/realtime/notification.store.ts`
- `apps/admin-web/src/features/agentTask/store/agent-task-realtime.store.ts`

Pages:

- Dashboard displays latest realtime messages.
- `/agent-tasks` shows a realtime task status table.

## Test Method

1. Start infrastructure and API.
2. Login from admin web and keep the browser open.
3. Trigger an Agent Task state transition through API.
4. Verify Dashboard message list and `/agent-tasks` update without refresh.

Example API sequence:

```bash
curl -X POST http://localhost:3000/api/agent-tasks \
  -H 'Content-Type: application/json' \
  -d '{"tenantId":"00000000-0000-0000-0000-000000000001","agentId":"agent-1","operatorId":"user-1","prompt":"run"}'
```

## Interview Explanation

The backend authenticates WebSocket connections with the same JWT used by HTTP APIs, then maps every connection to tenant, user, and business channels. Agent Task state changes are emitted immediately after the state machine commits the transition and writes audit/state logs.

This design keeps realtime delivery out of controllers. Business services publish domain events, and the WebSocket provider handles delivery strategy. In production, the same event contract can be backed by Redis Pub/Sub or MQ fanout for multi-instance deployment.

