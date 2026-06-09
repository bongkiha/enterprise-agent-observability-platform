# AI Engine Integration Layer

## Business Goal

The AI Engine layer isolates Agent runtime orchestration from concrete model providers. Agent Task, Tool Risk, Trace Audit, and Audit Report modules depend on the `AiEngine` interface instead of calling cloud LLMs, local models, or mock engines directly.

This keeps governance controls stable while model providers change.

## User Roles

- Operator: creates Agent tasks and reviews outputs.
- Security reviewer: checks high-risk tool calls and sensitive data hits.
- Tenant admin: configures which engine a tenant can use.
- Platform engineer: monitors latency, error rate, token usage, and provider health.

## API List

| Method | Path | Description |
| --- | --- | --- |
| POST | `/api/ai-engine/mock-run` | Test endpoint that runs `MockAiEngine` and returns task output, tool-call risk, token usage, trace id, and audit report id |
| POST | `/api/ai-engine/cloud-run` | Runs the configured OpenAI-compatible cloud engine through the same governance response contract |
| GET | `/api/ai-engine/cloud-config` | Returns provider, model, base URL, timeout, and masked API key status |
| PUT | `/api/ai-engine/cloud-config` | Updates runtime cloud provider configuration from the admin console |

Example:

```json
{
  "tenantId": "tenant-1",
  "agentId": "agent-1",
  "taskId": "task-1",
  "operatorId": "user-1",
  "prompt": "Check quota status",
  "toolNames": ["trace.search"]
}
```

Cloud engine configuration:

```bash
OPENAI_API_KEY=sk-...
AI_ENGINE_OPENAI_MODEL=gpt-5.1
AI_ENGINE_OPENAI_BASE_URL=https://api.openai.com/v1
AI_ENGINE_REQUEST_TIMEOUT_MS=30000
```

## Main Business Flow

1. Agent runtime receives a task request.
2. `AiEngineService` validates `RunAgentTaskInput`.
3. Service selects an engine: `MockAiEngine`, `CloudLLMEngine`, or future `LocalModelEngine`.
4. Engine returns task output, trace id, token usage, and tool-call risk results.
5. High-risk tool calls return `WAITING_APPROVAL` so the future Agent Task state machine can enter approval flow.
6. Service writes audit log with tenant, operator, task id, request id, and result.
7. Future modules will persist trace/span/tool-call data through RabbitMQ and push state changes by WebSocket.

`CloudLLMEngine` calls the OpenAI Responses API through `POST /v1/responses`. It maps provider output into `RunAgentTaskResult` and never exposes raw provider responses to controllers.

Admin Web exposes the configuration page at `/ai-engine-config`. The page submits API keys to the backend and only displays masked key status. It also provides a cloud engine connection test through `/api/ai-engine/cloud-run`.

## State Transition Explanation

The current AI Engine layer does not mutate `agent_task` directly. It only returns enough information for a future Agent Task state machine:

- Low-risk execution: `RUNNING -> COMPLETED`
- High-risk tool call: `RUNNING -> TOOL_CALLING -> WAITING_APPROVAL`
- Engine failure: `RUNNING -> FAILED`

The state machine must remain outside the provider engine so every transition can write state logs, audit logs, MQ events, and WebSocket events.

## Risk and Security Design

- `MockAiEngine` detects destructive tool names and sensitive terms such as secrets, tokens, and passwords.
- High-risk results set `approvalRequired=true`.
- Raw secrets should not be stored in audit logs. Inputs use digests where possible.
- `CloudLLMEngine` reads provider configuration from environment variables and fails with `AI_ENGINE_NOT_CONFIGURED` when no API key is available.
- Runtime updates from Admin Web are in-memory only; production deployments should persist tenant/provider secrets in an encrypted secret store or encrypted database column.
- Raw provider responses are not returned to clients; only normalized output, trace id, token usage, tool risk, status, and audit report id are exposed.
- Tenant-level provider key isolation is still a future hardening task. Current implementation uses a platform-level key from environment configuration.
- `LocalModelEngine` is reserved for private deployments where prompts cannot leave the tenant boundary.

## Monitoring Metrics

Future production metrics should include:

- `ai_engine_run_total{engine,result}`
- `ai_engine_latency_ms{engine}`
- `ai_engine_token_usage_total{tenantId,engine}`
- `ai_engine_tool_risk_total{riskLevel}`
- `ai_engine_approval_required_total`
- `ai_engine_provider_error_total{engine}`

## Test Cases

Current Jest coverage:

- Mock engine blocks high-risk tool calls.
- Mock engine allows low-risk tool calls.
- Service validates required input fields.
- Cloud engine fails explicitly while not configured.
- Cloud engine adapts OpenAI Responses API output into the governance result shape.

## Interview Explanation

The AI Engine layer is an anti-corruption layer between Agent governance and model providers. The platform should not scatter direct LLM calls across business modules. Instead, Agent Task uses `AiEngineService`, which validates input, selects an engine, records audit logs, and returns governance-ready output.

This design is enterprise-friendly because model execution, tool risk, trace correlation, audit reporting, and approval routing all pass through one controlled boundary. Cloud providers and local models can be swapped without changing Agent Task state machine logic.
