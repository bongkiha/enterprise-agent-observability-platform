# Agent Task State Machine

## Business Goal

Agent Task is the runtime control plane for AI Agent execution. It records task lifecycle, prevents illegal status updates, writes every state transition to `agent_task_state_log`, and creates an audit trail for security review and incident investigation.

## Data Model

### `agent_task`

Stores the current task snapshot:

- `id`
- `tenant_id`
- `agent_id`
- `agent_version_id`
- `operator_id`
- `trace_id`
- `status`
- `prompt`
- `result_summary`
- `failure_reason`
- `created_at`
- `updated_at`

Indexes:

- `idx_agent_task_tenant_status`
- `idx_agent_task_tenant_created_at`
- `idx_agent_task_agent`

### `agent_task_state_log`

Stores append-only transition history:

- `id`
- `tenant_id`
- `task_id`
- `from_status`
- `to_status`
- `operator_id`
- `reason`
- `request_id`
- `metadata`
- `created_at`

Indexes:

- `idx_agent_task_state_log_task_created_at`
- `idx_agent_task_state_log_tenant_created_at`

## API List

| Method | Path | Description |
| --- | --- | --- |
| POST | `/api/agent-tasks` | Create task in `CREATED` |
| POST | `/api/agent-tasks/:taskId/start` | `CREATED -> RUNNING` |
| POST | `/api/agent-tasks/:taskId/enter-tool-calling` | `RUNNING -> TOOL_CALLING` |
| POST | `/api/agent-tasks/:taskId/enter-waiting-approval` | `TOOL_CALLING -> WAITING_APPROVAL` |
| POST | `/api/agent-tasks/:taskId/approve` | `WAITING_APPROVAL -> APPROVED` |
| POST | `/api/agent-tasks/:taskId/reject` | `WAITING_APPROVAL -> REJECTED` |
| POST | `/api/agent-tasks/:taskId/complete` | `RUNNING/APPROVED -> COMPLETED` |
| POST | `/api/agent-tasks/:taskId/fail` | Allowed active states -> `FAILED` |
| POST | `/api/agent-tasks/:taskId/cancel` | Allowed active states -> `CANCELLED` |

## State Machine

Allowed transitions:

```text
CREATED -> RUNNING
CREATED -> CANCELLED
RUNNING -> TOOL_CALLING
RUNNING -> COMPLETED
RUNNING -> FAILED
RUNNING -> CANCELLED
TOOL_CALLING -> RUNNING
TOOL_CALLING -> WAITING_APPROVAL
TOOL_CALLING -> FAILED
WAITING_APPROVAL -> APPROVED
WAITING_APPROVAL -> REJECTED
WAITING_APPROVAL -> CANCELLED
WAITING_APPROVAL -> FAILED
APPROVED -> RUNNING
APPROVED -> COMPLETED
APPROVED -> FAILED
APPROVED -> CANCELLED
```

Terminal states cannot transition again:

- `COMPLETED`
- `FAILED`
- `REJECTED`
- `CANCELLED`
- `BLOCKED`

Illegal transitions throw `AGENT_TASK_INVALID_TRANSITION`.

## Main Business Flow

1. Client creates task.
2. State machine writes `agent_task` with `CREATED`.
3. State machine writes initial `agent_task_state_log`.
4. Runtime starts task: `CREATED -> RUNNING`.
5. Tool execution enters `TOOL_CALLING`.
6. High-risk tool call enters `WAITING_APPROVAL`.
7. Reviewer approves or rejects.
8. Runtime completes, fails, or cancels the task.
9. Every transition writes state log and audit log.

## MQ and WebSocket Extension Points

Future production implementation should emit:

- `agent.task.state.changed` MQ event after transition commit.
- WebSocket event to admin web for task status refresh.
- Trace persistence event when `trace_id` exists.
- Risk approval event when entering `WAITING_APPROVAL`.

## Monitoring Metrics

Recommended metrics:

- `agent_task_transition_total{from,to}`
- `agent_task_invalid_transition_total{from,to}`
- `agent_task_status_total{status}`
- `agent_task_duration_seconds`
- `agent_task_waiting_approval_total`

## Test Cases

Current Jest coverage:

- Task creation writes initial state log.
- Approval flow writes a log for every transition.
- Invalid transition throws business error.
- Terminal task cannot transition again.

## Interview Explanation

The key design choice is that task status is never updated directly. All changes go through `AgentTaskStateMachine`, which validates the current state, writes the new state, appends `agent_task_state_log`, and records an audit event.

This solves three enterprise problems:

1. Consistency: status and state log are written in one repository transaction.
2. Auditability: every transition has operator, requestId, reason, and timestamp.
3. Governance: high-risk tool calls can pause execution in `WAITING_APPROVAL` instead of being executed silently.

