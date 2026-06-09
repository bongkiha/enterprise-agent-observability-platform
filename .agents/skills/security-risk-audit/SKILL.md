---
name: security-risk-audit
description: 实现企业安全能力时使用，包括 IP 风控、设备指纹、黑名单、灰名单、限流、降级、敏感数据命中日志、审计日志、审批和安全工单。
---

# 安全风控审计 Skill

## 目标

为 AI Agent 治理平台构建企业安全与数字信任能力。

## 安全功能

必须支持：

1. IP 风控
2. 设备指纹
3. 黑名单
4. 灰名单
5. 限流
6. 降级
7. 敏感数据检测
8. 工具调用风险规则
9. 高风险审批
10. 审计日志
11. 安全工单流转

## IP 风控规则

追踪：

1. 真实客户端 IP
2. trusted proxy 配置
3. user agent
4. ASN，如果可用
5. ISP，如果可用
6. 国家 / 地区，如果可用
7. 请求频率
8. 异常登录
9. 异常 Agent 任务执行

不要盲目信任 X-Forwarded-For。

## 设备指纹

存储：

1. fingerprintId
2. tenantId
3. userId
4. platform
5. deviceModel
6. osVersion
7. appVersion
8. Web 浏览器指纹
9. firstSeenAt
10. lastSeenAt
11. riskLevel

## 黑名单和灰名单

黑名单应该直接阻断。

灰名单应该触发：

1. 更强限流
2. 额外审批
3. CAPTCHA 或二次验证
4. 更低额度优先级
5. 风险事件记录

## 限流

按以下维度限流：

1. tenant
2. user
3. IP
4. device
5. Agent
6. tool
7. API path

根据任务要求使用 Redis 计数器、滑动窗口或固定窗口。

## 审计日志要求

审计日志必须包含：

1. operatorId
2. tenantId
3. action
4. resourceType
5. resourceId
6. beforeSnapshot，如果需要
7. afterSnapshot，如果需要
8. ip
9. deviceFingerprint
10. result
11. requestId
12. createdAt

## 安全工单流转

工单状态：

- OPEN
- ASSIGNED
- PROCESSING
- WAITING_REVIEW
- REJECTED
- ESCALATED
- CLOSED

每个工单必须包含：

1. 来源风险事件
2. 处理人
3. 优先级
4. 状态
5. 操作日志
6. 附件
7. 评论或聊天会话

## Codex 输出要求

实现后必须汇报：

1. 安全规则
2. 数据模型
3. 中间件或 Guard
4. Redis key 设计
5. 测试用例
6. 风险分析
7. 面试讲法
