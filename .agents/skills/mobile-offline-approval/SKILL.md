---
name: mobile-offline-approval
description: 实现 Android Kotlin 或 HarmonyOS ArkTS 移动审批、离线草稿、WorkManager 重试、Room 本地队列、DataStore token、设备绑定、扫码、相机、定位、NFC、蓝牙和弱网处理时使用。
---

# 移动端离线审批 Skill

## 目标

实现 Android Kotlin 与 HarmonyOS ArkTS 的企业移动审批和边缘节点运维能力。

## Android 定位

Android 应用不是普通消费者端，而是企业安全审批与边缘节点运维端。

核心功能：

1. 登录和 token 续期
2. 高风险 Agent 调用审批
3. 安全工单处理
4. 风险消息推送
5. 扫码绑定边缘节点
6. 拍照上传证据
7. 定位上报
8. 离线审批草稿
9. WorkManager 重试补传
10. Room 本地队列
11. DataStore token 存储
12. 弱网处理

## Android 架构

使用：

1. MVVM
2. Repository
3. UseCase
4. Retrofit
5. OkHttp 拦截器
6. Coroutine
7. Flow
8. Room
9. DataStore
10. WorkManager

## Android 包结构

```txt
app/src/main/java/.../
├── data
│   ├── local
│   ├── remote
│   ├── repository
│   └── mapper
├── domain
│   ├── model
│   ├── repository
│   └── usecase
├── presentation
│   ├── approval
│   ├── ticket
│   ├── edge
│   └── auth
└── core
```

## HarmonyOS 定位

HarmonyOS 应用是多端审批、采集、扫码和服务卡片客户端。

核心功能：

1. 登录
2. 审批列表
3. 审批详情
4. 风险事件详情
5. 工单处理
6. 扫码绑定设备
7. 文件和图片上传
8. 离线草稿
9. 边缘节点状态
10. 待审批服务卡片

## HarmonyOS 规则

使用：

1. ArkTS 类型约束
2. 组件化 UI
3. Navigation 页面栈
4. 路由参数
5. http 请求封装
6. token 管理
7. 相机权限
8. 文件权限
9. 定位权限
10. 手机、平板、穿戴和服务卡片适配

## 离线规则

离线任务必须包含：

1. localId
2. serverId，如果存在
3. businessType
4. payload
5. attachmentRefs
6. retryCount
7. status
8. lastError
9. createdAt
10. updatedAt

状态：

- DRAFT
- PENDING_UPLOAD
- UPLOADING
- UPLOADED
- FAILED

## Codex 输出要求

实现后必须汇报：

1. 移动端架构
2. 数据流
3. 离线队列设计
4. token 续期设计
5. 权限处理
6. 弱网策略
7. 面试讲法
