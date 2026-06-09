import { create } from "zustand";
import type { RealtimeEvent } from "./realtime.types";

interface NotificationState {
  connected: boolean;
  events: RealtimeEvent[];
  setConnected: (connected: boolean) => void;
  pushEvent: (event: RealtimeEvent) => void;
  clearEvents: () => void;
}

// Notification store is the single frontend inbox for WebSocket events across dashboard and pages.
export const useNotificationStore = create<NotificationState>((set) => ({
  connected: false,
  events: [],
  setConnected: (connected) => set({ connected }),
  pushEvent: (event) =>
    set((state) => ({
      events: [event, ...state.events].slice(0, 50)
    })),
  clearEvents: () => set({ events: [] })
}));

