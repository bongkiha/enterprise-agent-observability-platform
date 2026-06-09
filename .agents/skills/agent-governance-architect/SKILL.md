---
name: agent-governance-architect
description: 设计 AI Agent 治理、运行时观测、Trace、Span、Tool Call 审计、审批流、风险事件、边缘 Agent 监控和企业 AI 数据闭环功能时使用。
---

# Agent 治理架构 Skill

## 目标

设计具备清晰业务边界、强审计能力、可面试讲解的企业级 AI Agent 治理模块。

## 触发任务

当任务提到以下内容时，使用本 Skill：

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

## 必须输出的设计内容

每个 Agent 治理模块都要输出：

1. 业务目标
2. 用户角色
3. 数据模型
4. API 列表
5. 状态机，如果适用
6. MQ 事件，如果适用
7. WebSocket 事件，如果适用
8. 风险与安全设计
9. 监控指标
10. 面试讲法

## 核心领域模型

推荐数据表：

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

## Agent Task 状态机

允许状态：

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

规则：

1. 不允许直接更新 status。
2. 必须使用状态机服务。
3. 必须校验状态流转。
4. 必须写状态日志。
5. 必须发送 WebSocket 事件。
6. 必须写审计日志。
7. 必要时发送 MQ 事件做异步处理。

## Tool Call 审计要求

每次工具调用必须记录：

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

除非明确要求并且已加密，否则不要存储原始密钥或敏感原文数据。

## 风险审批规则

以下情况高风险工具调用必须进入审批：

1. 工具风险等级为 HIGH
2. 检测到敏感数据
3. 租户额度出现异常
4. IP 或设备指纹可疑
5. 用户角色没有直接执行权限

## 数据闭环

每次 Agent 执行都应该进入治理闭环：

1. Trace 数据进入运行时观测。
2. Tool Call 数据进入审计中心。
3. 风险事件进入审批流。
4. 被拒绝事件反向优化风险规则。
5. 失败 Trace 创建工程工单。
6. 额度流水进入计费分析。
7. 边缘节点指标进入运维看板。

## Codex 输出要求

实现时必须包含：

1. 修改文件
2. 主业务流程
3. API 示例
4. 状态流转说明
5. 测试用例
6. 面试讲法
