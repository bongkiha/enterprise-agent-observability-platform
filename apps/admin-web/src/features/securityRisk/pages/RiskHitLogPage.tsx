import { queryRiskHitLogs } from "../api/security-risk.api";
import { SecurityRiskTablePage } from "../components/SecurityRiskTablePage";
import type { RiskHitLog } from "../types/security-risk.types";
import { labelRiskLevel } from "@/shared/i18n/business-labels";

export function RiskHitLogPage() {
  return (
    <SecurityRiskTablePage<RiskHitLog>
      title="风控命中日志"
      description="记录黑名单、灰名单、设备指纹和限流决策的审计轨迹。"
      load={queryRiskHitLogs}
      filters="hit"
      columns={[
        { key: "action", title: "动作", render: (item) => item.action },
        { key: "risk", title: "风险", render: (item) => labelRiskLevel(item.riskLevel) },
        { key: "ip", title: "IP", render: (item) => item.ip },
        { key: "device", title: "设备", render: (item) => item.deviceFingerprint ?? "-" },
        { key: "path", title: "API", render: (item) => `${item.method} ${item.apiPath}` },
        { key: "reason", title: "原因", render: (item) => item.reason ?? "-" },
        { key: "created", title: "创建时间", render: (item) => new Date(item.createdAt).toLocaleString() }
      ]}
    />
  );
}
