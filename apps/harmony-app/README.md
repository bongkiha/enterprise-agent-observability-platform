# HarmonyOS Mobile Approval App

This module is an ArkTS skeleton for multi-device mobile approval scenarios. It covers approval review, security ticket handling, risk event context, edge device binding, image upload, offline drafts and a service card for pending approval count.

## Directory Structure

```text
apps/harmony-app
├── build-profile.json5
├── oh-package.json5
└── entry
    ├── build-profile.json5
    └── src/main
        ├── ets
        │   ├── components
        │   ├── entryability
        │   ├── models
        │   ├── pages
        │   ├── router
        │   ├── services/http
        │   ├── services/offline
        │   ├── services/token
        │   └── widget
        ├── module.json5
        └── resources
```

## Run

Open `apps/harmony-app` with DevEco Studio, sync the project, then run the `entry` module on an emulator or HarmonyOS device. The repository does not vendor HarmonyOS SDK binaries.

## Interview Notes

- The app separates `pages`, `components`, `models`, `services` and `router` so UI, domain data and integration logic can evolve independently.
- `HttpClient` injects bearer tokens from `TokenManager` and provides a single point for timeout, retry and refresh-token policies.
- Offline approval actions should be written to local storage first, then replayed through a background task when network connectivity returns.
- The service card displays pending approval count so high-risk approvals are visible without opening the full app.
- Device binding and image upload pages are isolated because they require platform permissions and stricter local validation.
