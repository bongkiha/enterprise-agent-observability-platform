import type { AgentTaskStatus } from "@enterprise/trace-schema";
import { PermissionGuard } from "@/shared/components/PermissionGuard";
import { useNotificationStore } from "@/shared/realtime/notification.store";

const focusStatuses: AgentTaskStatus[] = ["RUNNING", "WAITING_APPROVAL", "FAILED"];

// This page is a placeholder for the enterprise operations dashboard and its ECharts panels.
export function DashboardPage() {
  const connected = useNotificationStore((state) => state.connected);
  const events = useNotificationStore((state) => state.events);

  return (
    <main className="page-shell">
      <section className="dashboard-header">
        <p className="eyebrow">运行时治理</p>
        <h1>Agent 可观测控制台</h1>
        <p>
          在统一运维界面监控 Agent 任务状态、风险审批、额度压力和 Trace 持久化状态。
        </p>
      </section>

      <section className="status-grid" aria-label="Agent 任务重点状态">
        {focusStatuses.map((status) => (
          <article className="status-card" key={status}>
            <span>{status}</span>
            <strong>0</strong>
          </article>
        ))}
      </section>

      <PermissionGuard code="agent.task.read">
        <section className="ops-strip">
          <span>Trace 查询和任务审批组件将在这里展示。</span>
        </section>
      </PermissionGuard>

      <section className="realtime-panel">
        <div className="panel-title">
          <h2>实时消息</h2>
          <span className={connected ? "ws-online" : "ws-offline"}>
            {connected ? "已连接" : "未连接"}
          </span>
        </div>
        <div className="message-list">
          {events.slice(0, 8).map((event, index) => (
            <article key={`${event.type}-${event.occurredAt}-${index}`} className="message-item">
              <strong>{event.type}</strong>
              <span>{event.channel}</span>
              <time>{new Date(event.occurredAt).toLocaleTimeString()}</time>
            </article>
          ))}
          {events.length === 0 ? <div className="empty-inline">暂无实时消息。</div> : null}
        </div>
      </section>
    </main>
  );
}
