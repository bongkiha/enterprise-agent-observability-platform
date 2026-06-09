import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { approveTask, getApprovalDetail, rejectTask } from "../api/approval.api";
import type { ApprovalRecord, ApprovalTask } from "../types/approval.types";
import { labelApprovalStatus, labelRiskLevel } from "@/shared/i18n/business-labels";

export function ApprovalDetailPage() {
  const { id = "" } = useParams();
  const [task, setTask] = useState<ApprovalTask | null>(null);
  const [records, setRecords] = useState<ApprovalRecord[]>([]);
  const [comment, setComment] = useState("");

  const load = async () => {
    const result = await getApprovalDetail(id);
    setTask(result.task);
    setRecords(result.records);
  };

  useEffect(() => { void load(); }, [id]);

  const decide = async (action: "approve" | "reject") => {
    if (action === "approve") await approveTask(id, comment);
    else await rejectTask(id, comment);
    setComment("");
    await load();
  };

  if (!task) return <main className="page-shell"><div className="empty-inline">加载中。</div></main>;

  return (
    <main className="page-shell">
      <section className="page-heading"><h1>{task.title}</h1><p>{task.category} · {labelRiskLevel(task.riskLevel)} · {labelApprovalStatus(task.status)}</p></section>
      <section className="ops-panel">
        <div className="compact-form">
          <input placeholder="审批意见" value={comment} onChange={(event) => setComment(event.target.value)} />
          <button disabled={task.status !== "PENDING"} onClick={() => { void decide("approve"); }}>通过</button>
          <button disabled={task.status !== "PENDING"} onClick={() => { void decide("reject"); }}>拒绝</button>
        </div>
      </section>
      <div className="table-wrap">
        <table className="data-table">
          <thead><tr><th>原状态</th><th>新状态</th><th>操作人</th><th>备注</th><th>创建时间</th></tr></thead>
          <tbody>{records.map((item) => <tr key={item.id}><td>{labelApprovalStatus(item.fromStatus)}</td><td>{labelApprovalStatus(item.toStatus)}</td><td>{item.operatorId}</td><td>{item.comment ?? "-"}</td><td>{new Date(item.createdAt).toLocaleString()}</td></tr>)}</tbody>
        </table>
      </div>
    </main>
  );
}
