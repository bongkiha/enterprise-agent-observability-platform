---
name: quota-billing-consistency
description: 实现额度套餐活动、Redis Lua 额度扣减、租户额度、套餐订单状态机、真实支付接入、支付超时取消、额度回滚和最终一致性校准时使用。
---

# 额度计费一致性 Skill

## 目标

为 AI Agent 使用场景实现高并发额度扣减和 SaaS 计费一致性。

## 业务映射

在本项目中：

- 秒杀活动 = 限时 AI 额度套餐活动
- 库存 = 额度套餐库存
- 订单 = 租户额度套餐购买订单
- 支付 = 企业 SaaS 支付
- 库存回滚 = 额度套餐库存回滚或额度回滚
- 订单超时 = 未支付套餐订单超时取消
- 库存一致性 = Redis 活动库存与 PostgreSQL 套餐库存一致性
- 订单状态推送 = 套餐订单 WebSocket 状态推送

## 核心数据表

推荐数据表：

- tenant_package
- tenant_quota
- tenant_quota_ledger
- quota_activity
- quota_activity_stock
- billing_order
- payment_record
- payment_callback_log
- quota_reconciliation_log

## Redis Key 设计

使用：

```txt
quota:tenant:{tenantId}:remaining
quota:tenant:{tenantId}:used
quota:agent:{agentId}:daily_limit
quota:activity:{activityId}:stock
quota:deduct:record:{requestId}
quota:order:{orderId}:lock
```

## Redis Lua 扣减规则

Lua 脚本必须：

1. 通过 requestId 检查幂等
2. 检查租户剩余额度
3. 检查 Agent 单日限制
4. 扣减租户额度
5. 增加已用额度
6. 写入扣减标记
7. 返回结构化结果码

禁止把检查和扣减拆成多个 Redis 命令。

## 套餐订单状态机

允许状态：

- CREATED
- PENDING_PAY
- PAID
- PROVISIONING
- PROVISIONED
- CANCELLED
- PROVISION_FAILED
- REFUNDING
- REFUNDED

规则：

1. 只允许合法状态流转。
2. 每次流转写入 billing_order_state_log。
3. 支付回调必须幂等。
4. 超时取消不能取消已支付订单。
5. 开通失败必须发出回滚事件。
6. 订单状态变化必须发送 WebSocket 事件。

## MQ 事件

使用事件：

- billing.order.created
- billing.order.paid
- billing.order.timeout
- billing.order.provision
- billing.order.provisioned
- billing.order.provision_failed
- quota.ledger.persist
- quota.rollback
- quota.reconcile

## 一致性策略

1. Redis 处理热点额度扣减。
2. PostgreSQL 是最终事实源。
3. MQ 异步持久化额度流水。
4. BullMQ 执行校准任务。
5. 失败 MQ 消息进入 DLQ。
6. 管理员可以手动重投 DLQ 消息。
7. 每个消费者必须幂等。

## 测试要求

添加测试：

1. 并发扣减额度
2. 重复 requestId
3. 额度不足
4. 支付回调幂等
5. 超时取消竞态
6. 开通失败回滚
7. 校准不一致场景

## Codex 输出要求

实现后必须汇报：

1. 一致性流程
2. Redis keys
3. Lua 脚本行为
4. MQ 事件
5. 状态机
6. 测试
7. 面试讲法
