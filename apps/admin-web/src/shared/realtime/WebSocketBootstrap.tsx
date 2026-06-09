import { useEffect } from "react";
import { useAuthStore } from "@/features/auth/store/auth.store";
import { connectWebSocket, disconnectWebSocket } from "./websocket.client";

// WebSocketBootstrap binds the realtime connection to the authenticated layout lifecycle.
export function WebSocketBootstrap() {
  const accessToken = useAuthStore((state) => state.accessToken);

  useEffect(() => {
    if (accessToken) {
      connectWebSocket();
      return () => disconnectWebSocket();
    }

    disconnectWebSocket();
    return undefined;
  }, [accessToken]);

  return null;
}

