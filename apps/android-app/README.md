# Enterprise Android Approval Client

## Positioning

This Android app is an enterprise security approval and edge operations client, not a consumer mobile app. It handles high-risk Agent approval, security ticket processing, edge node binding, evidence upload, and weak-network offline retry.

## Architecture

```text
app/src/main/java/com/enterprise/agentapproval
├── core
│   ├── datastore
│   ├── network
│   └── worker
├── data
│   ├── local
│   ├── mapper
│   ├── remote
│   └── repository
├── domain
│   ├── model
│   ├── repository
│   └── usecase
└── presentation
    ├── approval
    ├── auth
    ├── edge
    └── ticket
```

## Runtime Flow

1. `AuthViewModel` calls `LoginUseCase`.
2. `AuthRepositoryImpl` logs in with Retrofit and stores tokens in `TokenDataStore`.
3. `TokenInterceptor` injects `Authorization` and mobile device headers.
4. Approval and ticket ViewModels expose `StateFlow` UI state.
5. Failed approval decisions and ticket transitions are saved to Room `offline_draft`.
6. `OfflineUploadWorker` retries pending drafts when network connectivity returns.

## Offline Draft Table

The Room table includes:

- `localId`
- `serverId`
- `businessType`
- `payload`
- `attachmentRefs`
- `retryCount`
- `status`
- `lastError`
- `createdAt`
- `updatedAt`

Supported statuses:

```text
DRAFT
PENDING_UPLOAD
UPLOADING
UPLOADED
FAILED
```

## Run

Open `apps/android-app` in Android Studio and sync Gradle. This repository does not currently include a Gradle Wrapper for the Android app; generate one from Android Studio or run `gradle wrapper` with a local Gradle installation.

After wrapper generation:

```bash
cd apps/android-app
./gradlew :app:assembleDebug
```
