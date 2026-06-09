import { RiskLevelTag } from "./RiskLevelTag";
import type { AgentToolCallRecord } from "../types/agent-trace.types";

interface ToolCallAuditTableProps {
  items: AgentToolCallRecord[];
}

// ToolCallAuditTable shows sanitized digests and risk metadata without exposing raw sensitive content.
export function ToolCallAuditTable({ items }: ToolCallAuditTableProps) {
  if (items.length === 0) {
    return <div className="empty-inline">暂无工具调用记录。</div>;
  }

  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>工具</th>
            <th>Trace</th>
            <th>任务</th>
            <th>风险</th>
            <th>状态</th>
            <th>耗时</th>
            <th>敏感数据</th>
            <th>创建时间</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <td>{item.toolName}</td>
              <td>{item.traceId}</td>
              <td>{item.taskId}</td>
              <td>
                <RiskLevelTag level={item.riskLevel} />
              </td>
              <td>{item.status}</td>
              <td>{item.latencyMs}ms</td>
              <td>{item.sensitiveDataHit ? "是" : "否"}</td>
              <td>{new Date(item.createdAt).toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
