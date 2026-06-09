import { FormEvent, useEffect, useState } from "react";
import { fetchToolCallList } from "../api/agent-trace.api";
import { ToolCallAuditTable } from "../components/ToolCallAuditTable";
import type { AgentToolCallRecord, PageResult, RiskLevel, TraceQuery } from "../types/agent-trace.types";

const defaultTenantId = "00000000-0000-0000-0000-000000000001";

// ToolCallAuditPage supports security review filters for risky Agent tool usage.
export function ToolCallAuditPage() {
  const [query, setQuery] = useState<TraceQuery>({
    tenantId: defaultTenantId,
    page: 1,
    pageSize: 10
  });
  const [data, setData] = useState<PageResult<AgentToolCallRecord>>({
    items: [],
    total: 0,
    page: 1,
    pageSize: 10
  });

  const load = async (nextQuery = query) => {
    setData(await fetchToolCallList(nextQuery));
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
        <h1>工具调用审计</h1>
        <p>复核工具执行风险、耗时和敏感数据命中情况。</p>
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
        <select
          value={query.riskLevel ?? ""}
          onChange={(event) =>
            setQuery({ ...query, riskLevel: (event.target.value || undefined) as RiskLevel | undefined })
          }
        >
          <option value="">全部风险</option>
          <option value="LOW">低</option>
          <option value="MEDIUM">中</option>
          <option value="HIGH">高</option>
        </select>
        <button type="submit">搜索</button>
      </form>

      <ToolCallAuditTable items={data.items} />
      <div className="pagination-bar">
        <span>共 {data.total} 条</span>
      </div>
    </main>
  );
}
