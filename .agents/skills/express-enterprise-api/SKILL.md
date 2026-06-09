---
name: express-enterprise-api
description: 实现 Express + TypeScript 后端模块时使用，包括 TypeORM、PostgreSQL、Redis、RabbitMQ、BullMQ、JWT、refresh token、RBAC、Pino、Jest 和企业级异常处理。
---

# Express 企业级 API Skill

## 目标

为 AI Agent 治理与调用额度计费平台实现生产级 Express 后端模块。

## 模块结构

每个后端模块必须遵循：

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

## 后端标准

1. Controller 只负责解析请求和返回响应。
2. Service 负责业务逻辑。
3. Repository 封装 TypeORM 查询。
4. DTO 校验请求参数。
5. Entity 必须包含必要索引。
6. 使用统一响应格式。
7. 使用全局异常处理。
8. 使用 Pino 结构化日志。
9. 使用 JWT 鉴权中间件。
10. 使用 RBAC 权限中间件。
11. 重要操作必须写审计日志。
12. 关键 API 必须暴露 Prometheus 指标。

## 统一响应结构

成功：

```json
{
  "code": 0,
  "message": "success",
  "data": {},
  "requestId": "string"
}
```

失败：

```json
{
  "code": "AUTH_401",
  "message": "Unauthorized",
  "requestId": "string"
}
```

## 鉴权要求

实现：

1. 用户注册
2. 密码登录
3. 邮箱验证码登录
4. 短信验证码登录
5. 扫码登录会话
6. access token
7. refresh token
8. refresh token 轮换
9. 退出登录
10. token 黑名单或 refresh token 失效

## RBAC 要求

支持：

1. 用户
2. 角色
3. 权限
4. 菜单
5. 按钮权限
6. API 权限
7. 租户级隔离

## MQ 要求

每个 RabbitMQ 消费者必须：

1. 幂等
2. 捕获并记录错误
3. 支持重试队列
4. 支持死信队列
5. 暴露指标
6. 记录失败原因

## BullMQ 要求

BullMQ 用于：

1. 套餐订单超时取消
2. 额度一致性校准
3. 审计报告生成
4. 边缘节点离线检测
5. 风险事件延迟复核

## 测试要求

添加测试：

1. 状态机
2. 鉴权流程
3. RBAC Guard
4. 额度扣减
5. MQ 消费者幂等
6. API 集成用例

## Codex 输出要求

实现后必须汇报：

1. 修改文件
2. 新增 API
3. 数据模型
4. 运行命令
5. 新增测试
6. 风险点
7. 面试讲法
