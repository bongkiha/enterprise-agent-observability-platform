# AuthModule and RBACModule Design

## 1. Module Goals

AuthModule solves identity verification for enterprise operators, tenants, auditors, security reviewers, and system administrators. It supports password login, email verification-code login, SMS verification-code login, QR-code login, JWT access token issuance, refresh token persistence, refresh token rotation, logout, and token invalidation.

RBACModule solves authorization after identity is confirmed. It controls route access, API access, menu visibility, button visibility, tenant isolation, and high-risk operation entry points. RBAC must be enforced by backend middleware and only mirrored by frontend rendering logic for user experience.

## 2. Backend Directory Design

```text
apps/api-server/src/modules/auth
├── auth.router.ts
├── auth.controller.ts
├── auth.service.ts
├── auth.repository.ts
├── dto
│   ├── register.dto.ts
│   ├── password-login.dto.ts
│   ├── email-code-login.dto.ts
│   ├── sms-code-login.dto.ts
│   ├── qr-login.dto.ts
│   └── refresh-token.dto.ts
├── entities
│   ├── user.entity.ts
│   ├── refresh-token.entity.ts
│   ├── login-code.entity.ts
│   └── qr-login-session.entity.ts
├── enums
│   ├── login-channel.enum.ts
│   └── token-status.enum.ts
├── guards
│   └── jwt-auth.guard.ts
└── tests

apps/api-server/src/modules/rbac
├── rbac.router.ts
├── rbac.controller.ts
├── rbac.service.ts
├── rbac.repository.ts
├── dto
├── entities
│   ├── role.entity.ts
│   ├── permission.entity.ts
│   ├── menu.entity.ts
│   ├── button.entity.ts
│   ├── api-permission.entity.ts
│   ├── user-role.entity.ts
│   └── role-permission.entity.ts
├── enums
│   └── permission-type.enum.ts
├── guards
│   └── rbac.guard.ts
└── tests
```

Controllers only parse requests and return unified responses. Services own login, token rotation, code verification, and permission aggregation. Repositories encapsulate TypeORM queries and row-level tenant filters.

## 3. Core Tables

### tenant

| Column | Type | Notes |
| --- | --- | --- |
| id | uuid | Primary key |
| name | varchar | Tenant display name |
| status | varchar | ACTIVE, DISABLED |
| created_at | timestamptz | Created time |
| updated_at | timestamptz | Updated time |

Index: `idx_tenant_status(status)`.

### user

| Column | Type | Notes |
| --- | --- | --- |
| id | uuid | Primary key |
| tenant_id | uuid | Tenant isolation key |
| username | varchar | Unique inside tenant |
| email | varchar | Optional login identity |
| phone | varchar | Optional login identity |
| password_hash | varchar | Argon2 or bcrypt hash |
| status | varchar | ACTIVE, LOCKED, DISABLED |
| last_login_at | timestamptz | Last successful login |
| created_at | timestamptz | Created time |
| updated_at | timestamptz | Updated time |

Indexes: `uk_user_tenant_username(tenant_id, username)`, `uk_user_tenant_email(tenant_id, email)`, `uk_user_tenant_phone(tenant_id, phone)`, `idx_user_tenant_status(tenant_id, status)`.

### refresh_token

| Column | Type | Notes |
| --- | --- | --- |
| id | uuid | Primary key |
| tenant_id | uuid | Tenant isolation key |
| user_id | uuid | Token owner |
| token_hash | varchar | Store hash only, never raw token |
| family_id | uuid | Token family for reuse detection |
| rotated_from_id | uuid | Previous token id |
| status | varchar | ACTIVE, ROTATED, REVOKED, EXPIRED |
| expires_at | timestamptz | Expiration time |
| ip | inet | Login IP |
| user_agent | varchar | User agent snapshot |
| device_fingerprint | varchar | Device identity |
| created_at | timestamptz | Created time |
| rotated_at | timestamptz | Rotation time |
| revoked_at | timestamptz | Logout or risk invalidation time |

Indexes: `idx_refresh_token_user_status(user_id, status)`, `idx_refresh_token_family(family_id)`, `idx_refresh_token_expires_at(expires_at)`.

### login_code

| Column | Type | Notes |
| --- | --- | --- |
| id | uuid | Primary key |
| tenant_id | uuid | Tenant isolation key |
| channel | varchar | EMAIL, SMS |
| target | varchar | Email address or phone number |
| code_hash | varchar | Store hash only |
| scene | varchar | LOGIN, REGISTER, RESET_PASSWORD |
| status | varchar | ACTIVE, USED, EXPIRED |
| expires_at | timestamptz | Short TTL |
| attempt_count | int | Verification attempts |
| request_id | varchar | Idempotency and audit correlation |
| created_at | timestamptz | Created time |
| used_at | timestamptz | Used time |

Indexes: `idx_login_code_target_scene(target, scene, status)`, `idx_login_code_expires_at(expires_at)`.

### qr_login_session

| Column | Type | Notes |
| --- | --- | --- |
| id | uuid | Primary key |
| tenant_id | uuid | Tenant isolation key |
| session_token_hash | varchar | QR session secret hash |
| status | varchar | CREATED, SCANNED, CONFIRMED, EXPIRED, CANCELLED |
| scanned_by_user_id | uuid | Mobile user who scanned |
| expires_at | timestamptz | Short TTL |
| created_at | timestamptz | Created time |
| scanned_at | timestamptz | Scan time |
| confirmed_at | timestamptz | Confirm time |

Indexes: `idx_qr_login_session_status(status)`, `idx_qr_login_session_expires_at(expires_at)`.

### role

| Column | Type | Notes |
| --- | --- | --- |
| id | uuid | Primary key |
| tenant_id | uuid | Tenant isolation key |
| code | varchar | Stable role code |
| name | varchar | Display name |
| description | varchar | Business description |
| status | varchar | ACTIVE, DISABLED |
| created_at | timestamptz | Created time |
| updated_at | timestamptz | Updated time |

Indexes: `uk_role_tenant_code(tenant_id, code)`, `idx_role_tenant_status(tenant_id, status)`.

### permission

| Column | Type | Notes |
| --- | --- | --- |
| id | uuid | Primary key |
| code | varchar | Stable permission code, for example `agent.task.read` |
| name | varchar | Display name |
| type | varchar | MENU, BUTTON, API |
| resource_id | uuid | Related menu, button, or API permission id |
| created_at | timestamptz | Created time |

Index: `uk_permission_code(code)`.

### menu

| Column | Type | Notes |
| --- | --- | --- |
| id | uuid | Primary key |
| parent_id | uuid | Menu tree parent |
| code | varchar | Menu permission code |
| name | varchar | Display name |
| route_path | varchar | React route path |
| component_key | varchar | Frontend lazy component key |
| sort_order | int | Menu order |
| visible | boolean | Whether shown in navigation |

Index: `idx_menu_parent_sort(parent_id, sort_order)`.

### button

| Column | Type | Notes |
| --- | --- | --- |
| id | uuid | Primary key |
| menu_id | uuid | Owning menu |
| code | varchar | Button permission code |
| name | varchar | Display name |
| action_key | varchar | Frontend action key |

Index: `uk_button_menu_code(menu_id, code)`.

### api_permission

| Column | Type | Notes |
| --- | --- | --- |
| id | uuid | Primary key |
| code | varchar | API permission code |
| method | varchar | HTTP method |
| path_pattern | varchar | Express route pattern |
| risk_level | varchar | LOW, MEDIUM, HIGH |
| require_approval | boolean | Whether high-risk approval is required |

Index: `idx_api_permission_method_path(method, path_pattern)`.

### user_role and role_permission

`user_role` links users to roles inside a tenant. `role_permission` links roles to permissions. Both tables must include `tenant_id`, `created_at`, and unique composite indexes to prevent duplicate grants.

## 4. API Design

All APIs return:

```json
{
  "code": 0,
  "message": "success",
  "data": {},
  "requestId": "req_xxx"
}
```

### Auth APIs

| Method | Path | Description |
| --- | --- | --- |
| POST | `/api/auth/register` | Register a user with password and tenant context |
| POST | `/api/auth/login/password` | Username, email, or phone plus password login |
| POST | `/api/auth/login/email-code/send` | Send email login code |
| POST | `/api/auth/login/email-code` | Verify email code and issue tokens |
| POST | `/api/auth/login/sms-code/send` | Send SMS login code |
| POST | `/api/auth/login/sms-code` | Verify SMS code and issue tokens |
| POST | `/api/auth/login/qr/session` | Create QR login session for web |
| GET | `/api/auth/login/qr/session/:id` | Poll QR login session status |
| POST | `/api/auth/login/qr/scan` | Mobile scans QR session |
| POST | `/api/auth/login/qr/confirm` | Mobile confirms QR login |
| POST | `/api/auth/token/refresh` | Rotate refresh token and issue new token pair |
| POST | `/api/auth/logout` | Revoke current refresh token |
| GET | `/api/auth/me` | Current user profile, roles, permissions, menus |

### RBAC APIs

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/rbac/users` | User list with tenant filter |
| POST | `/api/rbac/users/:id/roles` | Assign user roles |
| GET | `/api/rbac/roles` | Role list |
| POST | `/api/rbac/roles` | Create role |
| PUT | `/api/rbac/roles/:id` | Update role |
| POST | `/api/rbac/roles/:id/permissions` | Assign permissions to role |
| GET | `/api/rbac/permissions` | Permission tree |
| GET | `/api/rbac/menus` | Menu tree for current user |
| GET | `/api/rbac/api-permissions` | API permission list |

Admin APIs must be protected by both JWT middleware and RBAC middleware.

### Current Implementation

The first backend implementation exposes these routes:

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Public | Create `sys_user`, issue access token and persisted refresh token |
| POST | `/api/auth/login/password` | Public | Password login and refresh token persistence |
| POST | `/api/auth/login/email-code/send` | Public | Mock email verification-code sender |
| POST | `/api/auth/login/email-code` | Public | Email code login |
| POST | `/api/auth/login/sms-code/send` | Public | Mock SMS verification-code sender |
| POST | `/api/auth/login/sms-code` | Public | SMS code login |
| POST | `/api/auth/login/qr/session` | Public | Create mock QR login session |
| GET | `/api/auth/login/qr/session/:sessionId` | Public | Poll QR login session status |
| POST | `/api/auth/login/qr/confirm` | Public placeholder | Confirm QR login session for a user |
| POST | `/api/auth/token/refresh` | Public | Rotate refresh token and revoke token family on reuse |
| POST | `/api/auth/logout` | JWT | Revoke refresh token |
| GET | `/api/auth/me` | JWT | Current user, permission codes, and menus |
| GET | `/api/rbac/my-permissions` | JWT | Current user's permission codes |
| GET | `/api/rbac/my-menus` | JWT | Current user's visible menus |

Mock email/SMS and mock QR session storage are intentionally temporary. They preserve the interface and security flow while provider integration and Redis-backed QR sessions are still pending.

## 5. Login Flows

### Password Login

1. Validate request DTO.
2. Apply IP, device, and account rate limit.
3. Find user by tenant plus username, email, or phone.
4. Reject disabled or locked users.
5. Verify password hash.
6. Create access token with `sub`, `tenantId`, `roles`, `jti`, and short expiration.
7. Create refresh token, hash it, persist it as ACTIVE.
8. Write login audit log.
9. Return token pair and user permission summary.

### Email and SMS Code Login

1. Send-code API creates a short-lived `login_code` record and sends code through provider abstraction.
2. Verification API checks target, scene, status, TTL, and attempt count.
3. Mark code as USED inside the same transaction that issues refresh token.
4. Apply stronger rate limit by IP, target, tenant, and device fingerprint.
5. Return the same token pair format as password login.

### QR Login

1. Web creates a QR session with status CREATED and a short TTL.
2. Mobile scans QR token and calls scan API.
3. Backend validates session and marks it SCANNED.
4. Mobile confirms login after user interaction.
5. Backend marks session CONFIRMED, creates token pair for the web session, and writes audit log.
6. Web polls session or receives WebSocket notification and exchanges confirmation for tokens.

QR login must bind session token, tenant, IP snapshot, and device fingerprint to reduce replay risk.

## 6. JWT and Refresh Token Strategy

Access token:

- Short TTL, recommended 10 to 15 minutes.
- Stateless verification in `jwtAuthMiddleware`.
- Includes only minimal claims: `sub`, `tenantId`, `jti`, `roles`, `iat`, `exp`.
- Never stores secrets, raw permission trees, or sensitive profile data.

Refresh token:

- Long TTL, recommended 7 to 30 days depending on tenant policy.
- Raw token is returned only once.
- Database stores `token_hash`.
- Each refresh rotates the token:
  1. Verify hash and status ACTIVE.
  2. Mark old token ROTATED.
  3. Insert new token with same `family_id`.
  4. Link `rotated_from_id`.
  5. Return new access token and refresh token.
- If a ROTATED token is reused, revoke the whole token family and create a risk event.

Logout:

- Revoke current refresh token.
- Optionally blacklist access token `jti` in Redis until it expires for high-security tenants.

## 7. Express Middleware Design

Middleware order:

```text
requestIdMiddleware
pinoHttp
trustedProxyIpMiddleware
securityContextMiddleware
rateLimitMiddleware
express.json
public routes
jwtAuthMiddleware
rbacMiddleware
auditLogMiddleware
feature routers
errorMiddleware
```

`jwtAuthMiddleware` responsibilities:

- Read `Authorization: Bearer <token>`.
- Verify signature and expiration.
- Check token `jti` blacklist when enabled.
- Load minimal user status and tenant status.
- Attach `req.auth = { userId, tenantId, roles, tokenJti }`.
- Return `AUTH_401` for missing, expired, or invalid tokens.

`rbacMiddleware(permissionCode)` responsibilities:

- Read required permission code from route metadata.
- Resolve user permissions from Redis cache first, PostgreSQL fallback.
- Enforce tenant isolation.
- Reject missing permission with `RBAC_403`.
- For high-risk API permissions, mark request for approval flow or reject if direct execution is not allowed.

`auditLogMiddleware` responsibilities:

- Capture operator id, tenant id, action, resource type, resource id, IP, device fingerprint, result, and requestId.
- Write synchronously for critical auth/RBAC changes.
- Write asynchronously through RabbitMQ for lower-risk read-heavy operations.

## 8. Redis Key Design

| Key | Purpose | TTL |
| --- | --- | --- |
| `auth:access:blacklist:{jti}` | Invalidated access token ids | Access token remaining TTL |
| `auth:login:email:{tenantId}:{email}` | Email code rate limit | 1 to 5 minutes |
| `auth:login:sms:{tenantId}:{phone}` | SMS code rate limit | 1 to 5 minutes |
| `auth:login:ip:{ip}` | Login attempt limit | Sliding window |
| `rbac:user-perms:{tenantId}:{userId}` | Cached permission codes | 5 to 15 minutes |
| `rbac:role-version:{tenantId}` | Permission cache version | No TTL |
| `qr:login:{sessionId}` | QR session fast status | QR session TTL |

RBAC writes must invalidate `rbac:user-perms:*` for affected users or bump a role version key so stale permissions are rejected.

## 9. React Frontend Design

Feature structure:

```text
apps/admin-web/src/features/auth
├── api
├── components
├── hooks
├── pages
├── store
├── types
└── utils

apps/admin-web/src/features/rbac
├── api
├── components
├── hooks
├── pages
├── store
├── types
└── utils
```

Auth store should hold:

- `accessToken`
- `refreshToken`
- `user`
- `roles`
- `permissions`
- `menus`
- `tokenRefreshing`

Route guard behavior:

1. Public routes allow login pages.
2. Protected routes require access token.
3. On page refresh, call `/api/auth/me`.
4. If access token expires, Axios wrapper calls `/api/auth/token/refresh` once and retries queued requests.
5. If refresh fails, clear auth state and redirect to login.
6. Route metadata declares `permissionCode`.
7. Missing permission redirects to 403 page.

Permission rendering:

```tsx
<PermissionGate code="agent.task.approve">
  <Button>Approve</Button>
</PermissionGate>
```

The frontend hides menus and buttons for usability, but backend RBAC remains the real enforcement layer. Frontend permission checks must never be considered security boundaries.

## 10. Security and Audit Rules

- Passwords are stored only as strong one-way hashes.
- Verification codes and refresh tokens are stored only as hashes.
- Login and refresh flows record IP, user agent, device fingerprint, requestId, result, and failure reason.
- Do not blindly trust `X-Forwarded-For`; only honor proxy headers when trusted proxy config is enabled.
- Blacklisted accounts are blocked before credential verification.
- Graylisted devices or IPs require stricter rate limits or secondary verification.
- High-risk permissions such as quota rollback, risk-rule change, and approval override can require approval workflow.

## 11. Test Plan

Unit tests:

- Password hash verification.
- Email and SMS code status transitions.
- Refresh token rotation and reuse detection.
- RBAC permission aggregation.
- Menu tree generation.

Integration tests:

- Register, login, refresh, logout.
- Email-code login.
- SMS-code login.
- QR login session lifecycle.
- Protected API without token returns `AUTH_401`.
- Protected API without permission returns `RBAC_403`.
- Role permission update invalidates permission cache.

Concurrent tests:

- Multiple refresh requests using the same refresh token only allow one success.
- Reused rotated refresh token revokes token family.

## 12. Monitoring Metrics

- `auth_login_total{channel,result}`
- `auth_login_latency_ms{channel}`
- `auth_refresh_total{result}`
- `auth_token_reuse_detected_total`
- `rbac_check_total{result,permission}`
- `rbac_cache_hit_total`
- `rbac_cache_miss_total`
- `security_login_rate_limited_total`

Dashboards should show login success rate, auth failure spike, refresh failure spike, permission denial trend, and risky login source distribution.

## 13. Interview Explanation

This design separates authentication from authorization. AuthModule answers "who are you" through password, email code, SMS code, QR login, JWT, and refresh token rotation. RBACModule answers "what can you do" through user-role-permission mappings, menu permissions, button permissions, and API permissions.

The strongest consistency point is refresh token rotation. Refresh tokens are persisted as hashes, each refresh atomically rotates the token, and reuse of an old token revokes the whole token family. This prevents stolen refresh tokens from silently staying valid.

The strongest security point is that frontend permission rendering is only a UX layer. Every protected backend route still runs JWT and RBAC middleware, tenant isolation, audit logging, and optional high-risk approval checks.

The strongest enterprise point is auditability. Login, logout, refresh, role assignment, permission changes, and denied operations all carry `requestId`, `tenantId`, `operatorId`, IP, device fingerprint, and result. That makes the module explainable to security teams and traceable during incidents.

Common interviewer questions:

1. Why persist refresh tokens? To support logout, rotation, stolen-token detection, device session management, and audit.
2. Why hash refresh tokens? Because the database should not become a bearer-token leak source.
3. How do you avoid stale permissions? Cache permissions in Redis with version invalidation after role or permission changes.
4. Why enforce RBAC in backend if frontend hides buttons? Frontend code is untrusted; backend is the security boundary.
5. How does QR login avoid replay? Short TTL, hashed session token, status state machine, mobile confirmation, tenant binding, and device/IP audit.
