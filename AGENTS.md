# AGENTS.md

## 项目名称

企业 AI Agent 运行时观测、行为审计与调用额度计费平台

## 项目定位

本项目是一个面向企业 AI Agent 治理场景的企业级平台，核心能力包括 Agent 运行时观测、工具调用审计、敏感数据保护、调用额度计费、高风险审批、边缘 Agent 节点监控、安全事件工单流转和企业数据闭环。

系统必须按照真实企业项目标准开发，不能写成演示级 CRUD 后台。

## 核心业务领域

项目包含以下业务能力：

1. AI Agent 注册与版本管理
2. Agent 任务运行时状态机
3. Agent Trace、Span、Tool Call 审计
4. 敏感数据检测与风险事件记录
5. 企业租户额度套餐与 SaaS 计费
6. Redis Lua 原子扣减调用额度
7. RabbitMQ 异步持久化 Trace 与额度流水
8. 支付订单状态机
9. 支付超时取消
10. 额度回滚与最终一致性校准
11. 高风险工具调用审批流
12. IP 风控与设备指纹
13. 黑名单、灰名单、限流与降级
14. 安全事件工单流转
15. 1 对 1 聊天与多人安全协同会话
16. 边缘 Agent 节点绑定与指标监控
17. Android 离线审批与失败重试补传
18. HarmonyOS ArkTS 审批、采集、扫码和服务卡片场景
19. Prometheus 指标采集与 Grafana 看板
20. Docker Compose 与 Nginx 反向代理部署

## 技术栈

### 前端

- React
- TypeScript
- Vite
- React Router
- Zustand
- Axios
- ECharts
- WebSocket

### 后端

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

### 移动端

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

### HarmonyOS

- ArkTS
- Navigation
- http 请求封装
- token 管理
- 权限处理
- 多端布局
- 服务卡片

## 仓库结构

预期结构：

```txt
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
```

## 通用代码规则

1. 前端、后端和共享包统一使用 TypeScript。
2. 模块边界必须清晰，禁止把多个业务模块混在一起。
3. 不允许在 controller 中直接写复杂业务逻辑。
4. 后端模块必须遵循 router/controller/service/repository/entity/dto 分层结构。
5. 前端模块必须遵循 api/components/hooks/pages/store/types 结构。
6. 重要函数必须写注释，说明业务意图。
7. 所有公开 API 必须返回统一响应结构。
8. 所有受保护 API 必须校验 JWT。
9. 所有后台 API 必须校验 RBAC 权限。
10. 所有重要业务操作必须写审计日志。
11. 所有状态变更必须通过状态机校验。
12. 所有 MQ 消费者必须具备幂等性。
13. 所有额度扣减必须携带 requestId 做幂等控制。
14. Redis Lua 必须用于高频原子额度扣减场景。
15. 不允许暴露密钥、token、支付 key 或私有凭证。
16. 不允许硬编码环境配置。
17. 关键业务逻辑必须补充测试。
18. 新增重要模块时必须更新 README 或 docs。
19. 每次任务完成后，必须输出修改文件、运行命令、测试命令、风险点和面试讲法。
20. 除非任务明确要求，否则不要删除已有代码。

## 后端规则

后端根目录：`apps/api-server`

模块结构：

```txt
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
```

后端必须具备以下基础能力：

1. Config 配置模块
2. TypeORM DataSource
3. Redis Provider
4. RabbitMQ Provider
5. BullMQ Scheduler
6. Pino Logger
7. 全局异常处理
8. 统一响应中间件
9. 参数校验中间件
10. Auth 鉴权中间件
11. RBAC 权限中间件
12. 审计日志中间件
13. Prometheus 指标中间件

禁止在 Express 路由处理函数中直接实现业务逻辑。

## 前端规则

前端根目录：`apps/admin-web`

功能模块结构：

```txt
src/features/{feature}
├── api
├── components
├── hooks
├── pages
├── store
├── types
└── utils
```

前端必须具备以下基础能力：

1. Vite 环境变量
2. 路径别名
3. Axios 请求封装
4. access token 自动注入
5. refresh token 自动续期
6. 请求重试
7. 防重复提交
8. 统一错误处理
9. 路由守卫
10. RBAC 菜单渲染
11. 按钮级权限渲染
12. 表格搜索、分页和筛选
13. 新增、编辑、删除弹窗流程
14. ECharts Dashboard
15. WebSocket 消息通知与任务状态更新

## 额度与计费规则

业务替换规则：

1. “秒杀库存”表示限时 AI 额度套餐库存。
2. “订单”表示企业租户套餐购买订单。
3. “支付超时取消”表示未支付套餐订单超时取消。
4. “库存回滚”表示套餐库存回滚或调用额度回滚。
5. “订单状态推送”表示套餐订单和 Agent 任务状态的 WebSocket 推送。

一致性设计要求：

1. Redis 存储活动库存和租户额度热点数据。
2. PostgreSQL 是最终事实源。
3. Redis Lua 负责原子扣减额度。
4. RabbitMQ 异步持久化额度流水。
5. BullMQ 定期校准 Redis 与 PostgreSQL。
6. 死信消息必须支持后台手动重投。
7. 所有消费者必须幂等。

## Agent 运行时规则

Agent 任务状态：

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

每次状态流转必须：

1. 校验当前状态是否合法。
2. 写入状态变更日志。
3. 发送 WebSocket 事件。
4. 必要时发送 MQ 事件。
5. 写入审计日志。

## 安全规则

必须支持：

1. IP 风控
2. 设备指纹
3. 黑名单
4. 灰名单
5. 限流
6. 降级
7. 敏感数据命中日志
8. 风险规则
9. 风险事件
10. 审批流
11. 安全事件工单流转

除非已经配置可信代理，否则不能信任 `X-Forwarded-For`。

## 测试规则

必须逐步补充以下测试：

1. 状态机单元测试
2. Redis Lua 额度扣减包装器单元测试
3. Auth 与 RBAC 集成测试
4. 套餐订单状态流转集成测试
5. MQ 消费者集成测试
6. 额度扣减并发测试
7. k6 API 压测脚本

## 部署规则

基础设施必须包含：

1. Docker Compose
2. PostgreSQL
3. Redis
4. RabbitMQ
5. Nginx
6. Prometheus
7. Grafana
8. API 服务
9. Admin Web 服务

## Codex 输出规则

每次任务完成后，必须输出：

1. Summary：本次完成内容
2. Changed files：修改文件清单
3. Run commands：运行命令
4. Test commands：测试命令
5. Important implementation details：关键实现细节
6. Risks and TODOs：风险点和待办
7. Interview explanation：面试讲法
8. Next recommended task：下一步建议任务

## 面试导向

每个重要模块都要能解释：

1. 为什么需要这个模块
2. 它解决了什么企业问题
3. 数据如何流转
4. 如何保证一致性
5. 如何保证安全
6. 如何监控
7. 面试官可能会怎么问