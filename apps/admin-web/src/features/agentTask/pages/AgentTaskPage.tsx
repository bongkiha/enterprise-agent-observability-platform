import { useEffect } from "react";
import { useNotificationStore } from "@/shared/realtime/notification.store";
import type { AgentTaskStatusPayload } from "@/shared/realtime/realtime.types";
import { useAgentTaskRealtimeStore } from "../store/agent-task-realtime.store";

// AgentTaskPage listens to realtime status events and refreshes the task table projection.
export function AgentTaskPage() {
  const events = useNotificationStore((state) => state.events);
  const tasks = useAgentTaskRealtimeStore((state) => state.tasks);
  const upsertTask = useAgentTaskRealtimeStore((state) => state.upsertTask);

  useEffect(() => {
    const event = events.find((item) => item.type === "agent.task.status.changed");
    if (!event) {
      return;
    }

    const payload = event.payload as AgentTaskStatusPayload;
    upsertTask({
      taskId: payload.taskId,
      agentId: payload.agentId,
      status: payload.status,
      tenantId: payload.tenantId,
      userId: payload.userId,
      updatedAt: event.occurredAt
    });
  }, [events, upsertTask]);

  return (
    <main className="page-shell">
      <section className="page-heading">
        <h1>Agent 任务</h1>
        <p>展示 Agent 运行时状态机推送的实时任务状态变化。</p>
      </section>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>任务</th>
              <th>Agent</th>
              <th>状态</th>
              <th>更新时间</th>
            </tr>
          </thead>
          <tbody>
            {tasks.map((task) => (
              <tr key={task.taskId}>
                <td>{task.taskId}</td>
                <td>{task.agentId}</td>
                <td>{task.status}</td>
                <td>{new Date(task.updatedAt).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {tasks.length === 0 ? <div className="empty-inline">等待 Agent 任务事件。</div> : null}
    </main>
  );
}
