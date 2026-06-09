import { FormEvent, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { fetchTraceList } from "../api/agent-trace.api";
import type { AgentTraceRecord, PageResult, TraceQuery } from "../types/agent-trace.types";

const defaultTenantId = "00000000-0000-0000-0000-000000000001";

// AgentTraceListPage provides searchable trace history for runtime observability.
export function AgentTraceListPage() {
  const [query, setQuery] = useState<TraceQuery>({
    tenantId: defaultTenantId,
    page: 1,
    pageSize: 10
  });
  const [data, setData] = useState<PageResult<AgentTraceRecord>>({
    items: [],
    total: 0,
    page: 1,
    pageSize: 10
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async (nextQuery = query) => {
    setLoading(true);
    setError(null);
    try {
      setData(await fetchTraceList(nextQuery));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "加载 Trace 失败");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextQuery = { ...query, page: 1 };
    setQuery(nextQuery);
    void load(nextQuery);
  };

  return (
    <main className="page-shell">
      <section className="page-heading">
        <h1>Agent Trace</h1>
        <p>按 Agent、任务和创建时间检索运行时 Trace。</p>
      </section>

      <form className="filter-bar" onSubmit={submit}>
        <input
          value={query.tenantId}
          onChange={(event) => setQuery({ ...query, tenantId: event.target.value })}
          placeholder="租户 ID"
        />
        <input
          value={query.agentId ?? ""}
          onChange={(event) => setQuery({ ...query, agentId: event.target.value || undefined })}
          placeholder="Agent ID"
        />
        <input
          value={query.taskId ?? ""}
          onChange={(event) => setQuery({ ...query, taskId: event.target.value || undefined })}
          placeholder="任务 ID"
        />
        <input
          type="datetime-local"
          onChange={(event) => setQuery({ ...query, createdAtFrom: event.target.value || undefined })}
        />
        <input
          type="datetime-local"
          onChange={(event) => setQuery({ ...query, createdAtTo: event.target.value || undefined })}
        />
        <button type="submit">搜索</button>
      </form>

      {error ? <div className="form-error">{error}</div> : null}
      {loading ? <div className="empty-inline">正在加载 Trace...</div> : null}

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Trace ID</th>
              <th>Agent</th>
              <th>任务</th>
              <th>状态</th>
              <th>创建时间</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((trace) => (
              <tr key={trace.id}>
                <td>{trace.traceId}</td>
                <td>{trace.agentId}</td>
                <td>{trace.taskId}</td>
                <td>{trace.status}</td>
                <td>{new Date(trace.createdAt).toLocaleString()}</td>
                <td>
                  <Link to={`/agent-traces/${trace.traceId}?tenantId=${trace.tenantId}`}>详情</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="pagination-bar">
        <span>共 {data.total} 条</span>
        <button
          type="button"
          disabled={query.page <= 1}
          onClick={() => {
            const nextQuery = { ...query, page: query.page - 1 };
            setQuery(nextQuery);
            void load(nextQuery);
          }}
        >
          上一页
        </button>
        <span>第 {query.page} 页</span>
        <button
          type="button"
          disabled={query.page * query.pageSize >= data.total}
          onClick={() => {
            const nextQuery = { ...query, page: query.page + 1 };
            setQuery(nextQuery);
            void load(nextQuery);
          }}
        >
          下一页
        </button>
      </div>
    </main>
  );
}
