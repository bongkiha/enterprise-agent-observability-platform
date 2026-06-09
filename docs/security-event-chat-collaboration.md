# Security Event Chat Collaboration

## Business Goal

Security incidents often need fast collaboration between SOC operators, approvers, and platform engineers. The chat module binds conversations to security tickets or risk events, pushes messages in real time, and persists messages asynchronously through RabbitMQ.

## Data Model

- `chat_conversation`: conversation header, type (`DIRECT` or `GROUP`), scene binding such as `SECURITY_TICKET`.
- `chat_member`: participant list, role, and read cursor.
- `chat_message`: durable message store keyed by message id for MQ idempotency.

## APIs

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/chat/conversations` | Current user's conversations |
| POST | `/api/chat/conversations/direct` | Create 1-to-1 conversation |
| POST | `/api/chat/conversations/group` | Create group conversation |
| POST | `/api/chat/security-tickets/:ticketId/conversation` | Get or create a security-ticket collaboration conversation |
| GET | `/api/chat/conversations/:conversationId/messages` | Query conversation messages |
| POST | `/api/chat/conversations/:conversationId/messages` | Send message |
| POST | `/api/chat/conversations/:conversationId/read` | Mark message as read |

## Realtime and MQ

WebSocket event:

```text
chat.message.created
```

RabbitMQ event:

```text
chat.message.persist
```

Queue:

```text
chat.message.persist.queue
```

## Data Flow

1. Security ticket detail page calls `POST /api/chat/security-tickets/:ticketId/conversation`.
2. User sends message through `POST /api/chat/conversations/:conversationId/messages`.
3. API validates membership and publishes `chat.message.persist`.
4. API immediately broadcasts `chat.message.created` through WebSocket for low-latency collaboration.
5. RabbitMQ consumer persists `chat_message` idempotently by message id.
6. Client receives WebSocket event, appends the message, and calls the read API.

## Interview Explanation

The design separates real-time user experience from durable persistence. WebSocket gives operators instant visibility during security incident handling, while RabbitMQ makes message persistence retryable and auditable. Membership checks protect ticket conversations from cross-tenant or non-member access. Binding `chat_conversation.scene_type/scene_id` lets one security ticket own a stable collaboration room without hardcoding chat behavior into the ticket module.
