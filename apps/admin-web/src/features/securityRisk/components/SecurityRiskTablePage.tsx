import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";

export interface Column<T> {
  key: string;
  title: string;
  render: (item: T) => string | number;
}

interface SecurityRiskTablePageProps<T> {
  title: string;
  description: string;
  columns: Array<Column<T>>;
  load: (query: {
    tenantId?: string;
    keyword?: string;
    status?: string;
    targetType?: string;
    riskLevel?: string;
    page: number;
    pageSize: number;
  }) => Promise<{ items: T[]; total: number }>;
  renderActions?: (item: T) => ReactNode;
  toolbar?: ReactNode;
  filters?: "risk" | "list" | "hit";
}

const pageSize = 10;

export function SecurityRiskTablePage<T>({
  title,
  description,
  columns,
  load,
  renderActions,
  toolbar,
  filters = "risk"
}: SecurityRiskTablePageProps<T>) {
  const [tenantId, setTenantId] = useState("");
  const [keyword, setKeyword] = useState("");
  const [status, setStatus] = useState("");
  const [targetType, setTargetType] = useState("");
  const [riskLevel, setRiskLevel] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(false);
  const totalPages = useMemo(() => Math.max(1, Math.ceil(total / pageSize)), [total]);

  useEffect(() => {
    void reload();
  }, [page, status, targetType, riskLevel]);

  const reload = async () => {
    setLoading(true);
    try {
      const result = await load({
        tenantId: tenantId || undefined,
        keyword: keyword || undefined,
        status: status || undefined,
        targetType: targetType || undefined,
        riskLevel: riskLevel || undefined,
        page,
        pageSize
      });
      setItems(result.items);
      setTotal(result.total);
    } finally {
      setLoading(false);
    }
  };

  const search = () => {
    setPage(1);
    void reload();
  };

  return (
    <main className="page-shell">
      <section className="page-heading">
        <h1>{title}</h1>
        <p>{description}</p>
      </section>

      <section className="ops-panel">
        <div className="filter-bar">
          <input placeholder="租户 ID" value={tenantId} onChange={(event) => setTenantId(event.target.value)} />
          <input placeholder="关键词" value={keyword} onChange={(event) => setKeyword(event.target.value)} />
          {filters === "list" ? (
            <>
              <select value={targetType} onChange={(event) => setTargetType(event.target.value)}>
                <option value="">全部目标</option>
                <option value="IP">IP</option>
                <option value="DEVICE">设备</option>
                <option value="USER">用户</option>
                <option value="TENANT">租户</option>
              </select>
              <select value={status} onChange={(event) => setStatus(event.target.value)}>
                <option value="">全部状态</option>
                <option value="enabled">启用</option>
                <option value="disabled">禁用</option>
              </select>
            </>
          ) : (
            <select value={riskLevel} onChange={(event) => setRiskLevel(event.target.value)}>
              <option value="">全部风险</option>
              <option value="LOW">低</option>
              <option value="MEDIUM">中</option>
              <option value="HIGH">高</option>
              <option value="CRITICAL">严重</option>
            </select>
          )}
          <button type="button" onClick={search}>搜索</button>
        </div>
        {toolbar}
      </section>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              {columns.map((column) => <th key={column.key}>{column.title}</th>)}
              {renderActions ? <th>操作</th> : null}
            </tr>
          </thead>
          <tbody>
            {items.map((item, index) => (
              <tr key={index}>
                {columns.map((column) => <td key={column.key}>{column.render(item)}</td>)}
                {renderActions ? <td>{renderActions(item)}</td> : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {items.length === 0 ? <div className="empty-inline">{loading ? "加载中。" : "暂无数据。"}</div> : null}

      <div className="pagination-bar">
        <button type="button" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>上一页</button>
        <span>第 {page} / {totalPages} 页</span>
        <button type="button" disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)}>下一页</button>
      </div>
    </main>
  );
}
