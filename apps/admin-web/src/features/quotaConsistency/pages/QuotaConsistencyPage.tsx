import { useEffect, useMemo, useState } from "react";
import {
  handleReconciliationLog,
  queryReconciliationLogs,
  runManualReconcile,
  runManualRollback
} from "../api/quota-consistency.api";
import type { ReconciliationLog } from "../types/quota-consistency.types";
import { labelReconciliationStatus, labelReconciliationType } from "@/shared/i18n/business-labels";

const pageSize = 10;

// QuotaConsistencyPage gives operators a focused workflow for quota drift detection and repair.
export function QuotaConsistencyPage() {
  const [tenantId, setTenantId] = useState("");
  const [status, setStatus] = useState("");
  const [type, setType] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [items, setItems] = useState<ReconciliationLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [rollbackForm, setRollbackForm] = useState({
    tenantId: "",
    agentId: "",
    requestId: "",
    originalRequestId: "",
    amount: "1",
    reason: ""
  });

  const totalPages = useMemo(() => Math.max(1, Math.ceil(total / pageSize)), [total]);

  useEffect(() => {
    void loadLogs();
  }, [page, status, type]);

  const loadLogs = async () => {
    setLoading(true);
    try {
      const result = await queryReconciliationLogs({
        tenantId: tenantId || undefined,
        status: status || undefined,
        type: type || undefined,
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
    void loadLogs();
  };

  const reconcile = async (mode: "CHECK_ONLY" | "SYNC_REDIS_TO_POSTGRES" | "SYNC_POSTGRES_TO_REDIS") => {
    const result = await runManualReconcile({ tenantId: tenantId || undefined, mode });
    setMessage(`已检查 ${result.checked} 条，发现不一致 ${result.mismatches} 条，已修复 ${result.fixed} 条`);
    setPage(1);
    await loadLogs();
  };

  const rollback = async () => {
    const result = await runManualRollback({
      tenantId: rollbackForm.tenantId,
      agentId: rollbackForm.agentId,
      requestId: rollbackForm.requestId,
      originalRequestId: rollbackForm.originalRequestId || undefined,
      amount: Number(rollbackForm.amount),
      reason: rollbackForm.reason
    });
    setMessage(`回滚${result.duplicate ? "已幂等跳过" : "完成"}：剩余额度 ${result.remaining}，已用额度 ${result.used}`);
    await loadLogs();
  };

  const markLog = async (id: string, nextStatus: "FIXED" | "IGNORED") => {
    await handleReconciliationLog(id, { status: nextStatus, note: "管理员在控制台手动处理" });
    await loadLogs();
  };

  return (
    <main className="page-shell quota-page">
      <section className="page-heading">
        <h1>额度一致性</h1>
        <p>查看 Redis 热额度与 PostgreSQL 最终状态的对账异常。</p>
      </section>

      <section className="ops-panel">
        <div className="filter-bar">
          <input value={tenantId} onChange={(event) => setTenantId(event.target.value)} placeholder="租户 ID" />
          <select value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="">全部状态</option>
            <option value="OPEN">待处理</option>
            <option value="FIXED">已修复</option>
            <option value="IGNORED">已忽略</option>
          </select>
          <select value={type} onChange={(event) => setType(event.target.value)}>
            <option value="">全部类型</option>
            <option value="MISMATCH">不一致</option>
            <option value="ROLLBACK">回滚</option>
            <option value="MANUAL_SYNC">手动同步</option>
          </select>
          <button type="button" onClick={search}>搜索</button>
        </div>
        <div className="action-row">
          <button type="button" onClick={() => reconcile("CHECK_ONLY")}>仅检查</button>
          <button type="button" onClick={() => reconcile("SYNC_REDIS_TO_POSTGRES")}>同步 Redis 到 PostgreSQL</button>
          <button type="button" onClick={() => reconcile("SYNC_POSTGRES_TO_REDIS")}>同步 PostgreSQL 到 Redis</button>
        </div>
      </section>

      <section className="ops-panel">
        <div className="compact-form">
          <input placeholder="租户 ID" value={rollbackForm.tenantId} onChange={(event) => setRollbackForm({ ...rollbackForm, tenantId: event.target.value })} />
          <input placeholder="Agent ID" value={rollbackForm.agentId} onChange={(event) => setRollbackForm({ ...rollbackForm, agentId: event.target.value })} />
          <input placeholder="回滚请求 ID" value={rollbackForm.requestId} onChange={(event) => setRollbackForm({ ...rollbackForm, requestId: event.target.value })} />
          <input placeholder="原请求 ID" value={rollbackForm.originalRequestId} onChange={(event) => setRollbackForm({ ...rollbackForm, originalRequestId: event.target.value })} />
          <input type="number" min="1" placeholder="额度数量" value={rollbackForm.amount} onChange={(event) => setRollbackForm({ ...rollbackForm, amount: event.target.value })} />
          <input placeholder="原因" value={rollbackForm.reason} onChange={(event) => setRollbackForm({ ...rollbackForm, reason: event.target.value })} />
          <button type="button" onClick={rollback}>回滚</button>
        </div>
      </section>

      {message ? <div className="empty-inline">{message}</div> : null}

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>租户</th>
              <th>类型</th>
              <th>状态</th>
              <th>Redis</th>
              <th>PostgreSQL</th>
              <th>差异</th>
              <th>创建时间</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id}>
                <td>{item.tenantId}</td>
                <td>{labelReconciliationType(item.type)}</td>
                <td>{labelReconciliationStatus(item.status)}</td>
                <td>{item.redisRemaining} / {item.redisUsed}</td>
                <td>{item.postgresRemaining} / {item.postgresUsed}</td>
                <td>{item.diffRemaining} / {item.diffUsed}</td>
                <td>{new Date(item.createdAt).toLocaleString()}</td>
                <td>
                  <div className="table-actions">
                    <button type="button" disabled={item.status !== "OPEN"} onClick={() => markLog(item.id, "FIXED")}>标记已修复</button>
                    <button type="button" disabled={item.status !== "OPEN"} onClick={() => markLog(item.id, "IGNORED")}>忽略</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {items.length === 0 ? <div className="empty-inline">{loading ? "加载中。" : "暂无对账异常。"}</div> : null}

      <div className="pagination-bar">
        <button type="button" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>上一页</button>
        <span>第 {page} / {totalPages} 页</span>
        <button type="button" disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)}>下一页</button>
      </div>
    </main>
  );
}
