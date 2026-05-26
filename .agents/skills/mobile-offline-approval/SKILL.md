---
name: mobile-offline-approval
description: Use when implementing Android Kotlin or HarmonyOS ArkTS mobile approval, offline draft, WorkManager retry, Room local queue, DataStore token, device binding, scan, camera, location, NFC, Bluetooth, and weak network handling.
---

# Mobile Offline Approval Skill

## Goal

Implement enterprise mobile approval and edge node operations for Android Kotlin and HarmonyOS ArkTS.

## Android Positioning

Android app is not a consumer app.
It is an enterprise security approval and edge node operation app.

Core features:

1. login and token renewal
2. high-risk Agent call approval
3. security ticket handling
4. risk push notification
5. scan to bind edge node
6. photo evidence upload
7. location upload
8. offline approval draft
9. WorkManager retry upload
10. Room local queue
11. DataStore token storage
12. weak network handling

## Android Architecture

Use:

1. MVVM
2. Repository
3. UseCase
4. Retrofit
5. OkHttp interceptor
6. Coroutine
7. Flow
8. Room
9. DataStore
10. WorkManager

## Android Package Structure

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

## HarmonyOS Positioning

HarmonyOS app is a multi-device approval, collection, scan and service-card client.

Core features:

1. login
2. approval list
3. approval detail
4. risk event detail
5. ticket processing
6. scan to bind device
7. file and image upload
8. offline draft
9. edge node status
10. service card for pending approvals

## HarmonyOS Rules

Use:

1. ArkTS type constraints
2. componentized UI
3. Navigation route stack
4. route params
5. http wrapper
6. token management
7. camera permission
8. file permission
9. location permission
10. phone, tablet, wearable and service card adaptation

## Offline Rules

Offline task must include:

1. local id
2. server id if exists
3. business type
4. payload
5. attachment refs
6. retry count
7. status
8. last error
9. createdAt
10. updatedAt

Statuses:

- DRAFT
- PENDING_UPLOAD
- UPLOADING
- UPLOADED
- FAILED

## Codex Output Requirement

After implementation, report:

1. Mobile architecture
2. Data flow
3. Offline queue design
4. Token renewal design
5. Permission handling
6. Weak network strategy
7. Interview explanation
