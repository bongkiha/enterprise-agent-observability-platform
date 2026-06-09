import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { getTicketDetail, transitionTicket } from "../api/approval.api";
import type { SecurityTicket, SecurityTicketLog } from "../types/approval.types";
import { getOrCreateTicketConversation } from "@/features/chat/api/chat.api";
import { ChatWindow } from "@/features/chat/components/ChatWindow";
import { labelPriority, labelTicketStatus } from "@/shared/i18n/business-labels";

export function SecurityTicketDetailPage() {
  const { id = "" } = useParams();
  const [ticket, setTicket] = useState<SecurityTicket | null>(null);
  const [logs, setLogs] = useState<SecurityTicketLog[]>([]);
  const [status, setStatus] = useState("PROCESSING");
  const [assigneeId, setAssigneeId] = useState("");
  const [comment, setComment] = useState("");
  const [conversationId, setConversationId] = useState<string | null>(null);

  const load = async () => {
    const result = await getTicketDetail(id);
    setTicket(result.ticket);
    setLogs(result.logs);
    const conversation = await getOrCreateTicketConversation(id);
    setConversationId(conversation.id);
  };
  useEffect(() => { void load(); }, [id]);

  const submit = async () => {
    await transitionTicket(id, { status, assigneeId: assigneeId || undefined, comment });
    await load();
  };

  if (!ticket) return <main className="page-shell"><div className="empty-inline">加载中。</div></main>;

  return (
    <main className="page-shell">
      <section className="page-heading"><h1>{ticket.title}</h1><p>{labelPriority(ticket.priority)} · {labelTicketStatus(ticket.status)} · {ticket.sourceType}</p></section>
      <section className="ops-panel"><div className="compact-form"><select value={status} onChange={(event) => setStatus(event.target.value)}><option value="ASSIGNED">已分派</option><option value="PROCESSING">处理中</option><option value="WAITING_REVIEW">待复核</option><option value="REJECTED">已拒绝</option><option value="ESCALATED">已升级</option><option value="CLOSED">已关闭</option></select><input placeholder="负责人" value={assigneeId} onChange={(event) => setAssigneeId(event.target.value)} /><input placeholder="备注" value={comment} onChange={(event) => setComment(event.target.value)} /><button onClick={() => { void submit(); }}>流转</button></div></section>
      {conversationId ? <ChatWindow conversationId={conversationId} title="安全协同会话" /> : null}
      <div className="table-wrap"><table className="data-table"><thead><tr><th>原状态</th><th>新状态</th><th>操作人</th><th>备注</th><th>创建时间</th></tr></thead><tbody>{logs.map((item) => <tr key={item.id}><td>{labelTicketStatus(item.fromStatus)}</td><td>{labelTicketStatus(item.toStatus)}</td><td>{item.operatorId}</td><td>{item.comment ?? "-"}</td><td>{new Date(item.createdAt).toLocaleString()}</td></tr>)}</tbody></table></div>
    </main>
  );
}
