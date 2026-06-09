import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { queryApprovalTasks } from "../api/approval.api";
import type { ApprovalTask } from "../types/approval.types";
import { labelApprovalStatus, labelRiskLevel } from "@/shared/i18n/business-labels";

const pageSize = 10;

export function ApprovalCenterPage() {
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [items, setItems] = useState<ApprovalTask[]>([]);
  const totalPages = useMemo(() => Math.max(1, Math.ceil(total / pageSize)), [total]);

  useEffect(() => {
    void queryApprovalTasks({ status: status || undefined, page, pageSize }).then((result) => {
      setItems(result.items);
      setTotal(result.total);
    });
  }, [page, status]);

  return (
    <main className="page-shell">
      <section className="page-heading">
        <h1>审批中心</h1>
        <p>处理等待治理复核的高风险 Agent 操作。</p>
      </section>
      <div className="filter-bar">
        <select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
          <option value="">全部状态</option>
          <option value="PENDING">待审批</option>
          <option value="APPROVED">已通过</option>
          <option value="REJECTED">已拒绝</option>
          <option value="EXPIRED">已过期</option>
        </select>
      </div>
      <div className="table-wrap">
        <table className="data-table">
          <thead><tr><th>标题</th><th>类型</th><th>风险</th><th>状态</th><th>过期时间</th><th>操作</th></tr></thead>
          <tbody>{items.map((item) => (
            <tr key={item.id}>
              <td>{item.title}</td><td>{item.category}</td><td>{labelRiskLevel(item.riskLevel)}</td><td>{labelApprovalStatus(item.status)}</td>
              <td>{new Date(item.expiresAt).toLocaleString()}</td>
              <td><Link to={`/approvals/${item.id}`}>详情</Link></td>
            </tr>
          ))}</tbody>
        </table>
      </div>
      {items.length === 0 ? <div className="empty-inline">暂无审批任务。</div> : null}
      <div className="pagination-bar">
        <button disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>上一页</button>
        <span>第 {page} / {totalPages} 页</span>
        <button disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)}>下一页</button>
      </div>
    </main>
  );
}
