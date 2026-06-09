import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { fetchTraceDetail } from "../api/agent-trace.api";
import { SpanTimeline } from "../components/SpanTimeline";
import { ToolCallAuditTable } from "../components/ToolCallAuditTable";
import type { TraceDetail } from "../types/agent-trace.types";

// TraceDetailPage connects trace metadata, span timeline, and tool-call audit in one inspection view.
export function TraceDetailPage() {
  const { traceId = "" } = useParams();
  const [searchParams] = useSearchParams();
  const tenantId = searchParams.get("tenantId") ?? "00000000-0000-0000-0000-000000000001";
  const [detail, setDetail] = useState<TraceDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchTraceDetail(tenantId, traceId)
      .then(setDetail)
      .catch((caught) => setError(caught instanceof Error ? caught.message : "加载详情失败"));
  }, [tenantId, traceId]);

  if (error) {
    return (
      <main className="page-shell">
        <div className="form-error">{error}</div>
      </main>
    );
  }

  if (!detail) {
    return <main className="page-shell">正在加载 Trace 详情...</main>;
  }

  return (
    <main className="page-shell">
      <section className="page-heading">
        <Link to="/agent-traces">返回</Link>
        <h1>{detail.trace.traceId}</h1>
        <p>
          Agent {detail.trace.agentId} · 任务 {detail.trace.taskId} · {detail.trace.status}
        </p>
      </section>

      <section className="detail-grid">
        <article className="detail-panel">
          <h2>Span 时间线</h2>
          <SpanTimeline spans={detail.spans} />
        </article>
        <article className="detail-panel">
          <h2>工具调用审计</h2>
          <ToolCallAuditTable items={detail.toolCalls} />
        </article>
      </section>
    </main>
  );
}
