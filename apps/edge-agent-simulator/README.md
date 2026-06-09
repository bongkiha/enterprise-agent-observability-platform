# Edge Agent Simulator

This simulator registers an edge node, reports heartbeat every 5 seconds, reports CPU/memory/network metrics every 10 seconds, and can simulate offline and risk events.

## Commands

```bash
pnpm --filter @enterprise/edge-agent-simulator dev
pnpm --filter @enterprise/edge-agent-simulator dev -- --nodeKey=edge-001 --bindCode=123456
pnpm --filter @enterprise/edge-agent-simulator dev -- --offlineAfter=30
pnpm --filter @enterprise/edge-agent-simulator dev -- --riskAfter=15
```

## Flow

1. `POST /api/edge-nodes/register` creates or updates the node.
2. Admin binds the node with `POST /api/edge-nodes/bind`.
3. Simulator sends `POST /api/edge-nodes/heartbeat` every 5 seconds.
4. Simulator sends `POST /api/edge-nodes/metrics` every 10 seconds.
5. BullMQ marks the node offline when heartbeat is stale.
