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
