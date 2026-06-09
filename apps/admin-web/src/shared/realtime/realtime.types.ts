export type RealtimeChannel = "agent-task" | "billing-order" | "risk-event" | "approval" | "chat";

export interface RealtimeEvent<TPayload = unknown> {
  type:
    | "agent.task.status.changed"
    | "billing.order.status.changed"
    | "approval.message.created"
    | "chat.message.created"
    | "risk.event.created"
    | "system.connected";
  channel: RealtimeChannel;
  tenantId: string;
  userId?: string;
  payload: TPayload;
  occurredAt: string;
}

export interface AgentTaskStatusPayload {
  tenantId: string;
  userId: string;
  taskId: string;
  agentId: string;
  status: string;
}
