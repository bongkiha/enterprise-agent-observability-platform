import { create } from "zustand";
import type { AgentTaskRealtimeRow } from "../types/agent-task.types";

interface AgentTaskRealtimeState {
  tasks: AgentTaskRealtimeRow[];
  upsertTask: (task: AgentTaskRealtimeRow) => void;
}

// This store keeps a lightweight realtime projection of Agent task status changes.
export const useAgentTaskRealtimeStore = create<AgentTaskRealtimeState>((set) => ({
  tasks: [],
  upsertTask: (task) =>
    set((state) => {
      const existing = state.tasks.filter((item) => item.taskId !== task.taskId);
      return { tasks: [task, ...existing].slice(0, 100) };
    })
}));

