---
name: react-enterprise-admin
description: 实现 React + TypeScript + Vite 企业后台功能时使用，包括路由、RBAC 权限渲染、Axios 封装、表格表单、ECharts、WebSocket 通知和前端工程化结构。
---

# React 企业后台 Skill

## 目标

构建面向 AI Agent 治理与调用额度计费平台的企业级 React 管理后台。

## 前端技术栈

- React
- TypeScript
- Vite
- React Router
- Zustand
- Axios
- ECharts
- WebSocket

## 功能目录结构

每个功能模块必须遵循：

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

## 必备前端基础设施

实现或复用：

1. Vite 环境变量
2. 路径别名
3. Axios 请求封装
4. access token 自动注入
5. refresh token 自动续期
6. 请求重试
7. 防重复提交
8. 错误码统一处理
9. 路由守卫
10. 权限守卫
11. 动态菜单渲染
12. 按钮权限渲染
13. WebSocket 客户端
14. 消息通知中心

## 页面要求

管理类页面必须包含：

1. 搜索表单
2. 表格
3. 分页
4. 筛选
5. 新增弹窗
6. 编辑弹窗
7. 删除确认
8. 详情抽屉或详情页
9. loading 状态
10. error 状态
11. empty 状态

## 重点页面

根据任务范围实现：

1. Dashboard
2. Agent 管理
3. Agent 任务列表
4. Agent Trace 详情
5. Tool Call 审计
6. 风险事件
7. 审批中心
8. 额度套餐活动
9. 套餐订单
10. 额度流水
11. 安全工单
12. 聊天协同
13. 边缘节点管理
14. 设备指纹
15. IP 风控
16. 黑名单和灰名单
17. 死信消息
18. 系统监控
19. RBAC 管理

## TypeScript 规则

1. 定义 API 请求类型和响应类型。
2. 请求封装必须使用泛型。
3. 除非无法避免，不要使用 any。
4. 业务类型放在 feature/types 中。
5. 多模块复用类型应迁移到 packages/shared-types。

## WebSocket 规则

WebSocket 用于：

1. Agent 任务状态
2. 套餐订单状态
3. 审批消息
4. 安全风险通知
5. MQ 死信告警
6. 边缘节点上线 / 下线告警

## ECharts Dashboard

Dashboard 应包含：

1. Agent 调用次数
2. Token 消耗量
3. 任务成功率
4. 风险事件趋势
5. 剩余额度趋势
6. 订单转化率
7. 死信消息数量
8. 边缘节点在线率
9. API 延迟
10. MQ 堆积

## Codex 输出要求

实现后必须汇报：

1. 修改文件
2. 页面路由
3. 新增组件
4. API 类型
5. 测试方式
6. 面试讲法
