---
name: observability-devops
description: 实现 Docker Compose、Nginx 反向代理、Prometheus 指标、Grafana 看板、Pino 日志、健康检查、k6 压测、数据库索引优化和慢 SQL 排查时使用。
---

# 可观测性与部署运维 Skill

## 目标

实现企业级部署、监控、日志、压测和故障排查能力。

## 必备基础设施

Docker Compose 必须包含：

1. api-server
2. admin-web
3. PostgreSQL
4. Redis
5. RabbitMQ
6. Nginx
7. Prometheus
8. Grafana

## Nginx 规则

Nginx 必须支持：

1. 前端静态资源托管
2. API 反向代理
3. WebSocket 代理
4. 上传大小配置
5. 代理超时配置
6. trusted proxy 请求头
7. 必要时启用 gzip 或其他压缩能力

## Prometheus 指标

采集：

1. HTTP 请求数量
2. HTTP 请求延迟
3. HTTP 错误数量
4. 鉴权失败数量
5. 额度扣减成功 / 失败数量
6. MQ 发布失败数量
7. MQ 消费失败数量
8. 死信消息数量
9. Redis 连接状态
10. PostgreSQL 查询延迟
11. Agent 任务数量
12. Agent 任务失败率
13. 风险事件数量
14. 边缘节点在线数量

## Grafana 看板

看板面板：

1. API QPS
2. API p95 延迟
3. API 错误率
4. Agent 任务成功率
5. 剩余额度趋势
6. 额度扣减失败率
7. RabbitMQ 队列深度
8. 死信消息数量
9. Redis 健康状态
10. PostgreSQL 慢 SQL 数量
11. 边缘节点在线率
12. 风险事件趋势

## Pino 日志

重要日志必须包含：

1. requestId
2. tenantId，如果有
3. userId，如果有
4. module
5. action
6. result
7. latency
8. 失败时的 error stack

## k6 测试

为以下接口添加压测：

1. 登录
2. 创建 Agent 任务
3. 额度扣减
4. Agent Trace 查询
5. 创建套餐订单
6. 审批列表查询

## 数据库优化

创建表时：

1. 为查询字段添加索引。
2. 为 tenantId + createdAt 添加联合索引。
3. 为 status 字段添加索引。
4. 避免无边界查询。
5. 必须分页。
6. 使用 EXPLAIN ANALYZE 分析慢 SQL。

## Codex 输出要求

实现后必须汇报：

1. 新增服务
2. 端口
3. 环境变量
4. 暴露的指标
5. Grafana 面板
6. k6 脚本使用方式
7. 故障排查清单
8. 面试讲法
