# Agent Trace, Span, and Tool Call Audit

## Business Goal

Trace / Span / Tool Call Audit provides the runtime evidence chain for AI Agent behavior. It records what task ran, which spans were executed, which tools were called, whether sensitive data was hit, and what risk level was assigned.

This module supports observability, security review, approval workflow, tenant audit, incident replay, and future data feedback loops.

## Data Model

### `agent_trace`

Stores one Agent execution trace.

Indexes:

- `uk_agent_trace_trace_id(trace_id)`
- `idx_agent_trace_tenant_agent_created_at(tenant_id, agent_id, created_at)`
- `idx_agent_trace_tenant_task_created_at(tenant_id, task_id, created_at)`
- `idx_agent_trace_created_at(created_at)`

### `agent_trace_span`

Stores ordered execution spans under a trace.

Indexes:

- `uk_agent_trace_span_span_id(span_id)`
- `idx_agent_trace_span_trace_started_at(trace_id, started_at)`
- `idx_agent_trace_span_tenant_task(tenant_id, task_id)`

### `agent_tool_call`

Stores sanitized tool-call audit records. Raw secret input/output should not be stored; use digests.

Indexes:

- `idx_agent_tool_call_tenant_agent_created_at(tenant_id, agent_id, created_at)`
- `idx_agent_tool_call_tenant_task_created_at(tenant_id, task_id, created_at)`
- `idx_agent_tool_call_tenant_risk_created_at(tenant_id, risk_level, created_at)`
- `idx_agent_tool_call_trace(trace_id)`
- `idx_agent_tool_call_tool_name(tenant_id, tool_name)`

## API List

| Method | Path | Description |
| --- | --- | --- |
| POST | `/api/agent-trace/traces` | Create trace |
| GET | `/api/agent-trace/traces` | Query trace list by tenant, agent, task, createdAt |
| GET | `/api/agent-trace/traces/:traceId?tenantId=...` | Query trace detail with spans and tool calls |
| POST | `/api/agent-trace/spans` | Create trace span |
| POST | `/api/agent-trace/tool-calls` | Record tool-call audit |
| GET | `/api/agent-trace/tool-calls` | Query tool-call audit list by tenant, agent, task, riskLevel, createdAt |

## Main Business Flow

1. Agent runtime creates an `agent_trace` when a task starts.
2. Runtime records `agent_trace_span` entries for Agent planning, model calls, tool calls, and system steps.
3. Every tool execution records `agent_tool_call` with input/output digest, latency, status, risk level, sensitive-data flag, operator, and trace id.
4. Admin web queries trace list for operational inspection.
5. Trace detail joins trace, spans, and tool calls to reconstruct the execution.
6. Security teams query tool-call audit by risk level and time range.

## Risk and Security Design

- Store `inputDigest` and `outputDigest`, not raw secrets.
- `riskLevel=HIGH` and `sensitiveDataHit=true` are signals for approval and risk event modules.
- `tenantId` is required on every query to preserve tenant isolation.
- Audit logs are written for trace creation, span creation, and tool-call records.

## Frontend Routes

| Route | Page |
| --- | --- |
| `/agent-traces` | Agent Trace list |
| `/agent-traces/:traceId?tenantId=...` | Trace detail with span timeline and tool-call audit |
| `/tool-call-audit` | Tool Call audit table |

## Monitoring Metrics

Recommended metrics:

- `agent_trace_created_total`
- `agent_trace_span_latency_ms{kind,status}`
- `agent_tool_call_total{riskLevel,status}`
- `agent_tool_call_sensitive_hit_total`
- `agent_tool_call_high_risk_total`

## Interview Explanation

Trace is the execution-level record, Span is the ordered step-level timeline, and Tool Call is the security audit record for external actions. The module separates observability from security audit while keeping them correlated by `traceId`, `taskId`, and `tenantId`.

The most important design point is that tool calls store digests and metadata instead of raw secrets. That gives auditors enough evidence to investigate behavior while reducing sensitive-data exposure.

