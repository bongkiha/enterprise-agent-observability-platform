import type { Server } from "node:http";
import { WebSocket, WebSocketServer } from "ws";
import { loadConfig } from "../config/env";
import { logger } from "../logger/pino.logger";
import { authTokenService } from "../modules/auth/auth-token.service";

export type RealtimeChannel = "agent-task" | "billing-order" | "risk-event" | "approval" | "chat" | "edge-node";

export interface RealtimeEvent<TPayload = unknown> {
  type:
    | "agent.task.status.changed"
    | "billing.order.status.changed"
    | "approval.message.created"
    | "chat.message.created"
    | "edge.node.status.changed"
    | "risk.event.created"
    | "system.connected";
  channel: RealtimeChannel;
  tenantId: string;
  userId?: string;
  payload: TPayload;
  occurredAt: string;
}

interface ClientContext {
  socket: WebSocket;
  userId: string;
  tenantId: string;
  channels: Set<RealtimeChannel>;
}

let webSocketServer: WebSocketServer | null = null;
const clients = new Set<ClientContext>();

// WebSocket provider owns authenticated realtime rooms for tenant, user, and business channels.
export function initializeWebSocket(server: Server): WebSocketServer {
  if (webSocketServer) {
    return webSocketServer;
  }

  const config = loadConfig();
  webSocketServer = new WebSocketServer({ server, path: config.websocket.path });

  webSocketServer.on("connection", (socket, request) => {
    const context = authenticateSocket(socket, request.url ?? "");
    if (!context) {
      socket.close(1008, "Unauthorized");
      return;
    }

    clients.add(context);
    sendEvent(context.socket, {
      type: "system.connected",
      channel: "agent-task",
      tenantId: context.tenantId,
      userId: context.userId,
      payload: { connected: true },
      occurredAt: new Date().toISOString()
    });

    socket.on("message", (raw) => handleClientMessage(context, raw.toString()));
    socket.on("close", () => clients.delete(context));
    socket.on("error", (error) => {
      logger.warn({ err: error, module: "websocket" }, "websocket client error");
      clients.delete(context);
    });
  });

  logger.info({ path: config.websocket.path, module: "websocket" }, "websocket server initialized");
  return webSocketServer;
}

export async function closeWebSocket(): Promise<void> {
  for (const client of clients) {
    client.socket.close(1001, "Server shutdown");
  }
  clients.clear();

  if (webSocketServer) {
    await new Promise<void>((resolve) => webSocketServer?.close(() => resolve()));
    webSocketServer = null;
  }
}

export function sendToUser<TPayload>(
  tenantId: string,
  userId: string,
  event: RealtimeEvent<TPayload>
): void {
  for (const client of clients) {
    if (client.tenantId === tenantId && client.userId === userId && client.channels.has(event.channel)) {
      sendEvent(client.socket, event);
    }
  }
}

export function sendToTenant<TPayload>(tenantId: string, event: RealtimeEvent<TPayload>): void {
  for (const client of clients) {
    if (client.tenantId === tenantId && client.channels.has(event.channel)) {
      sendEvent(client.socket, event);
    }
  }
}

export function broadcastRiskEvent<TPayload extends { riskEventId?: string }>(
  tenantId: string,
  payload: TPayload
): void {
  sendToTenant(tenantId, {
    type: "risk.event.created",
    channel: "risk-event",
    tenantId,
    payload,
    occurredAt: new Date().toISOString()
  });
}

export function broadcastAgentTaskStatusChanged(payload: {
  tenantId: string;
  userId: string;
  taskId: string;
  agentId: string;
  status: string;
}): void {
  const event: RealtimeEvent<typeof payload> = {
    type: "agent.task.status.changed",
    channel: "agent-task",
    tenantId: payload.tenantId,
    userId: payload.userId,
    payload,
    occurredAt: new Date().toISOString()
  };

  sendToTenant(payload.tenantId, event);
}

export function broadcastBillingOrderStatusChanged(payload: {
  tenantId: string;
  userId: string;
  orderId: string;
  orderNo: string;
  status: string;
}): void {
  const event: RealtimeEvent<typeof payload> = {
    type: "billing.order.status.changed",
    channel: "billing-order",
    tenantId: payload.tenantId,
    userId: payload.userId,
    payload,
    occurredAt: new Date().toISOString()
  };

  sendToTenant(payload.tenantId, event);
}

function authenticateSocket(socket: WebSocket, url: string): ClientContext | null {
  try {
    const token = new URL(url, "http://localhost").searchParams.get("token");
    if (!token) {
      return null;
    }

    const claims = authTokenService.verifyAccessToken(token);
    return {
      socket,
      tenantId: claims.tenantId,
      userId: claims.sub,
      channels: new Set<RealtimeChannel>([
        "agent-task",
        "billing-order",
        "risk-event",
        "approval",
        "chat",
        "edge-node"
      ])
    };
  } catch {
    return null;
  }
}

export function broadcastApprovalMessage(payload: {
  tenantId: string;
  userId?: string;
  approvalTaskId: string;
  status: string;
  title: string;
}): void {
  const event: RealtimeEvent<typeof payload> = {
    type: "approval.message.created",
    channel: "approval",
    tenantId: payload.tenantId,
    userId: payload.userId,
    payload,
    occurredAt: new Date().toISOString()
  };
  sendToTenant(payload.tenantId, event);
}

export function broadcastChatMessage(payload: {
  tenantId: string;
  conversationId: string;
  messageId: string;
  senderId: string;
  content: string;
  type: string;
  createdAt: string;
}): void {
  sendToTenant(payload.tenantId, {
    type: "chat.message.created",
    channel: "chat",
    tenantId: payload.tenantId,
    userId: payload.senderId,
    payload,
    occurredAt: payload.createdAt
  });
}

export function broadcastEdgeNodeStatusChanged(payload: {
  tenantId: string;
  nodeId: string;
  nodeKey: string;
  nodeName: string;
  status: string;
  lastHeartbeatAt: string | null;
  offlineDetectedAt: string | null;
}): void {
  sendToTenant(payload.tenantId, {
    type: "edge.node.status.changed",
    channel: "edge-node",
    tenantId: payload.tenantId,
    payload,
    occurredAt: new Date().toISOString()
  });
}

function handleClientMessage(context: ClientContext, raw: string): void {
  try {
    const message = JSON.parse(raw) as { type?: string; channel?: RealtimeChannel };
    if (message.type === "subscribe" && message.channel) {
      context.channels.add(message.channel);
    }
    if (message.type === "unsubscribe" && message.channel) {
      context.channels.delete(message.channel);
    }
  } catch {
    logger.warn({ module: "websocket", userId: context.userId }, "invalid websocket message");
  }
}

function sendEvent<TPayload>(socket: WebSocket, event: RealtimeEvent<TPayload>): void {
  if (socket.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify(event));
  }
}
