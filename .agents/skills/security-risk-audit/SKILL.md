---
name: security-risk-audit
description: Use when implementing enterprise security features such as IP risk control, device fingerprint, blacklist, graylist, rate limiting, degradation, sensitive data hit logs, audit logs, approval, and security tickets.
---

# Security Risk Audit Skill

## Goal

Build enterprise security and digital trust capabilities for AI Agent governance.

## Security Features

Must support:

1. IP risk control
2. device fingerprint
3. blacklist
4. graylist
5. rate limiting
6. degradation
7. sensitive data detection
8. tool-call risk rules
9. high-risk approval
10. audit log
11. security ticket workflow

## IP Risk Rules

Track:

1. real client IP
2. trusted proxy config
3. user agent
4. ASN if available
5. ISP if available
6. country/region if available
7. request frequency
8. abnormal login
9. abnormal Agent task execution

Do not blindly trust X-Forwarded-For.

## Device Fingerprint

Store:

1. fingerprintId
2. tenantId
3. userId
4. platform
5. device model
6. OS version
7. app version
8. browser fingerprint for web
9. firstSeenAt
10. lastSeenAt
11. riskLevel

## Blacklist and Graylist

Blacklist should block directly.
Graylist should trigger:

1. stronger rate limit
2. additional approval
3. CAPTCHA or secondary verification
4. lower quota priority
5. risk event logging

## Rate Limiting

Limit by:

1. tenant
2. user
3. IP
4. device
5. Agent
6. tool
7. API path

Use Redis counters and sliding window or fixed window depending on task requirement.

## Audit Log Requirements

Audit logs must include:

1. operatorId
2. tenantId
3. action
4. resourceType
5. resourceId
6. beforeSnapshot when needed
7. afterSnapshot when needed
8. ip
9. deviceFingerprint
10. result
11. requestId
12. createdAt

## Security Ticket Workflow

Ticket states:

- OPEN
- ASSIGNED
- PROCESSING
- WAITING_REVIEW
- REJECTED
- ESCALATED
- CLOSED

Every ticket must have:

1. source risk event
2. assignee
3. priority
4. status
5. operation log
6. attachments
7. comments or chat conversation

## Codex Output Requirement

After implementation, report:

1. Security rule
2. Data model
3. Middleware or guard
4. Redis key design
5. Test cases
6. Risk analysis
7. Interview explanation
