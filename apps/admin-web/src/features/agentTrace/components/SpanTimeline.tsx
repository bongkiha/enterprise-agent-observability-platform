import type { AgentTraceSpanRecord } from "../types/agent-trace.types";

interface SpanTimelineProps {
  spans: AgentTraceSpanRecord[];
}

// SpanTimeline renders ordered trace spans so operators can identify slow or failed execution steps.
export function SpanTimeline({ spans }: SpanTimelineProps) {
  if (spans.length === 0) {
    return <div className="empty-inline">暂无 Span 记录。</div>;
  }

  return (
    <ol className="span-timeline">
      {spans.map((span) => (
        <li key={span.id}>
          <div className="timeline-dot" />
          <div className="timeline-content">
            <div className="timeline-title">
              <strong>{span.name}</strong>
              <span>{span.kind}</span>
              <span>{span.latencyMs}ms</span>
            </div>
            <div className="timeline-meta">
              <span>{span.spanId}</span>
              <span>{new Date(span.startedAt).toLocaleString()}</span>
              <span>{span.status}</span>
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}
