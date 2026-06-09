import { useAuthStore } from "@/features/auth/store/auth.store";
import { useNotificationStore } from "./notification.store";
import type { RealtimeChannel, RealtimeEvent } from "./realtime.types";

let socket: WebSocket | null = null;
let reconnectTimer: number | null = null;
let manuallyClosed = false;

// WebSocket client owns token-based connection, channel subscription, and reconnect behavior.
export function connectWebSocket(): void {
  const token = useAuthStore.getState().accessToken;
  if (!token || socket?.readyState === WebSocket.OPEN || socket?.readyState === WebSocket.CONNECTING) {
    return;
  }

  manuallyClosed = false;
  const url = buildWebSocketUrl(token);
  socket = new WebSocket(url);

  socket.onopen = () => {
    useNotificationStore.getState().setConnected(true);
    subscribe("agent-task");
    subscribe("billing-order");
    subscribe("risk-event");
    subscribe("approval");
    subscribe("chat");
  };

  socket.onmessage = (message) => {
    const event = JSON.parse(message.data) as RealtimeEvent;
    useNotificationStore.getState().pushEvent(event);
  };

  socket.onclose = () => {
    useNotificationStore.getState().setConnected(false);
    socket = null;

    if (!manuallyClosed) {
      scheduleReconnect();
    }
  };

  socket.onerror = () => {
    socket?.close();
  };
}

export function disconnectWebSocket(): void {
  manuallyClosed = true;
  if (reconnectTimer) {
    window.clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
  socket?.close();
  socket = null;
  useNotificationStore.getState().setConnected(false);
}

export function subscribe(channel: RealtimeChannel): void {
  if (socket?.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify({ type: "subscribe", channel }));
  }
}

function scheduleReconnect(): void {
  if (reconnectTimer) {
    return;
  }

  reconnectTimer = window.setTimeout(() => {
    reconnectTimer = null;
    connectWebSocket();
  }, 2000);
}

function buildWebSocketUrl(token: string): string {
  const configured = import.meta.env.VITE_WS_URL || "/ws";
  const base =
    configured.startsWith("ws://") || configured.startsWith("wss://")
      ? configured
      : `${window.location.protocol === "https:" ? "wss:" : "ws:"}//${window.location.host}${configured}`;

  const url = new URL(base);
  url.searchParams.set("token", token);
  return url.toString();
}
