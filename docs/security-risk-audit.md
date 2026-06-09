# IP Risk Control and Device Fingerprint

## Business Goal

Security risk control protects Agent runtime APIs before business handlers execute. The module tracks real client IP, device fingerprint, blacklist, graylist, risk rules, Redis rate limiting, and risk hit audit logs.

## Data Model

- `ip_risk_record`: client IP profile, request count, blocked count, risk level, last seen time.
- `device_fingerprint`: browser/mobile device identity, tenant/user binding, platform, model, OS/app version, risk level.
- `blacklist`: IP/device/user/tenant targets that are blocked directly.
- `graylist`: suspicious IP/device/user/tenant targets with stricter limits and approval requirements.
- `risk_rule`: configurable risk policy metadata.
- `risk_hit_log`: immutable runtime hit log for blacklist, graylist, and rate-limit decisions.

## Trusted Proxy

`TRUSTED_PROXIES` is a comma-separated config. Supported values:

```text
loopback
127.0.0.1
10.0.0.0/8
```

`X-Forwarded-For` and `X-Real-IP` are trusted only when the direct peer IP matches this config. Otherwise, the socket remote address is used.

## Redis Keys

Fixed-window rate limiting uses:

```text
security:rate:ip:{ip}:{bucket}
security:rate:tenant:{tenantId}:{bucket}
security:rate:user:{userId}:{bucket}
security:rate:device:{fingerprintId}:{bucket}
security:rate:path:{apiPath}:{bucket}
```

The bucket is `floor(now / windowSeconds)`. Defaults:

```text
SECURITY_RATE_LIMIT_WINDOW_SECONDS=60
SECURITY_DEFAULT_RATE_LIMIT=120
SECURITY_GRAYLIST_RATE_LIMIT=20
```

## Runtime Flow

1. Extract real client IP with trusted proxy rules.
2. Upsert device fingerprint from `x-device-fingerprint` or `x-browser-fingerprint`.
3. Check blacklist for IP/device/user/tenant and block with `SECURITY_BLACKLIST_BLOCKED`.
4. Check graylist and switch to stricter Redis rate limits.
5. If graylisted mutating requests lack `x-risk-approval-token`, return `SECURITY_APPROVAL_REQUIRED`.
6. Apply Redis rate limiting by IP, tenant, user, device, and API path.
7. Write `risk_hit_log` for blacklist, graylist, and rate-limit hits.
8. Upsert `ip_risk_record` with request and blocked counters.

## APIs

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/security-risk/ip-risk-records` | Search IP risk records |
| GET | `/api/security-risk/device-fingerprints` | Search device fingerprints |
| GET | `/api/security-risk/blacklist` | Search blacklist |
| POST | `/api/security-risk/blacklist` | Create blacklist entry |
| PUT | `/api/security-risk/blacklist/:id` | Update blacklist entry |
| DELETE | `/api/security-risk/blacklist/:id` | Disable blacklist entry |
| GET | `/api/security-risk/graylist` | Search graylist |
| POST | `/api/security-risk/graylist` | Create graylist entry |
| PUT | `/api/security-risk/graylist/:id` | Update graylist entry |
| DELETE | `/api/security-risk/graylist/:id` | Disable graylist entry |
| GET | `/api/security-risk/risk-hit-logs` | Search risk hit logs |
| GET | `/api/security-risk/risk-rules` | Search risk rules |

## Admin Pages

- `/security/ip-risk`
- `/security/device-fingerprints`
- `/security/blacklist`
- `/security/graylist`
- `/security/risk-hit-logs`

## Interview Explanation

The core security point is not to trust forwarding headers blindly. The system only accepts `X-Forwarded-For` when the direct peer is a configured trusted proxy. Blacklist is a hard deny before business logic. Graylist is a soft-control state: it lowers rate-limit thresholds and requires approval for mutating requests. Redis handles high-frequency counters without database contention, while PostgreSQL stores durable device, IP, list, rule, and hit-log evidence for audit and investigation.
