# 企业 AI Agent 运行时观测平台

本仓库是一个基于 pnpm workspace 的 monorepo 项目，用于开发企业级 AI Agent 治理平台。项目围绕 AI Agent 运行时观测、工具调用审计、敏感数据风控、调用额度计费、高风险审批流和部署监控体系进行组织。

## 工作区结构

- `apps/admin-web`：React + TypeScript + Vite 管理后台。
- `apps/api-server`：Express + TypeScript API 服务。
- `packages/shared-types`：前后端共享的 API 类型和平台类型。
- `packages/request-sdk`：基于 Axios 的请求 SDK，占位给 Web 和后续客户端复用。
- `packages/auth-utils`：token 与 RBAC 权限工具，占位给多个应用复用。
- `packages/trace-schema`：Agent Trace、Span、Tool Call 审计相关类型定义。
- `infra`：Docker Compose、Nginx、PostgreSQL、Redis、RabbitMQ、Prometheus、Grafana 等基础设施配置。

## 常用命令

```bash
pnpm install
pnpm dev
pnpm build
pnpm typecheck
pnpm test
```

## 大模型 API 接入

API Server 通过 `apps/api-server/src/modules/ai-engine` 统一接入模型供应商。业务模块调用 `AiEngineService`，不要在 controller 或 Agent 任务状态机里直接调用第三方 LLM。

本地 mock 调用：

```bash
curl -X POST http://localhost:3000/api/ai-engine/mock-run \
  -H 'content-type: application/json' \
  -d '{"tenantId":"tenant-1","agentId":"agent-1","taskId":"task-1","operatorId":"user-1","prompt":"Check quota status","toolNames":["trace.search"]}'
```

云端 OpenAI 兼容调用需要配置：

```bash
OPENAI_API_KEY=sk-...
AI_ENGINE_OPENAI_MODEL=gpt-5.1
AI_ENGINE_OPENAI_BASE_URL=https://api.openai.com/v1
AI_ENGINE_REQUEST_TIMEOUT_MS=30000
```

然后调用：

```bash
curl -X POST http://localhost:3000/api/ai-engine/cloud-run \
  -H 'content-type: application/json' \
  -d '{"tenantId":"tenant-1","agentId":"agent-1","taskId":"task-1","operatorId":"user-1","prompt":"Summarize latest risk events","toolNames":["risk.event.search"]}'
```

后台前端入口：

```txt
/ai-engine-config
```

该页面支持查看密钥配置状态、更新 OpenAI 兼容模型配置、执行连接测试。前端不会回显完整 API Key，后端当前只做运行时内存更新；生产环境应改为租户级加密存储或 Secret Manager。

## 业务架构方向

后端业务逻辑必须放在 Service 和 Repository 中，Controller 只负责请求解析和响应映射。前端功能代码统一放在 `src/features/{feature}` 下，并集中维护请求封装、登录态、路由守卫、权限渲染和消息通知等基础能力。共享包只存放需要跨应用保持一致的类型、协议和工具。

## 基础设施方向

`infra/docker-compose.yml` 用于定义本地依赖和部署服务，包括 PostgreSQL、Redis、RabbitMQ、Prometheus、Grafana、API Server、Admin Web 和 Nginx 反向代理。

PostgreSQL 作为最终事实源；Redis 用于热点额度数据、限流数据和临时状态；RabbitMQ 用于异步持久化 Agent Trace、工具调用审计和额度流水。
