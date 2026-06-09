import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { querySecurityTickets } from "../api/approval.api";
import type { SecurityTicket } from "../types/approval.types";
import { labelPriority, labelTicketStatus } from "@/shared/i18n/business-labels";

const pageSize = 10;

export function SecurityTicketListPage() {
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [items, setItems] = useState<SecurityTicket[]>([]);
  const totalPages = useMemo(() => Math.max(1, Math.ceil(total / pageSize)), [total]);

  useEffect(() => {
    void querySecurityTickets({ status: status || undefined, page, pageSize }).then((result) => {
      setItems(result.items);
      setTotal(result.total);
    });
  }, [page, status]);

  return (
    <main className="page-shell">
      <section className="page-heading"><h1>安全工单</h1><p>风险事件调查与安全处置流程队列。</p></section>
      <div className="filter-bar"><select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}><option value="">全部状态</option><option value="OPEN">待处理</option><option value="ASSIGNED">已分派</option><option value="PROCESSING">处理中</option><option value="WAITING_REVIEW">待复核</option><option value="ESCALATED">已升级</option><option value="CLOSED">已关闭</option></select></div>
      <div className="table-wrap"><table className="data-table"><thead><tr><th>标题</th><th>优先级</th><th>状态</th><th>负责人</th><th>创建时间</th><th>操作</th></tr></thead><tbody>{items.map((item) => <tr key={item.id}><td>{item.title}</td><td>{labelPriority(item.priority)}</td><td>{labelTicketStatus(item.status)}</td><td>{item.assigneeId ?? "-"}</td><td>{new Date(item.createdAt).toLocaleString()}</td><td><Link to={`/security-tickets/${item.id}`}>详情</Link></td></tr>)}</tbody></table></div>
      {items.length === 0 ? <div className="empty-inline">暂无安全工单。</div> : null}
      <div className="pagination-bar"><button disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>上一页</button><span>第 {page} / {totalPages} 页</span><button disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)}>下一页</button></div>
    </main>
  );
}
