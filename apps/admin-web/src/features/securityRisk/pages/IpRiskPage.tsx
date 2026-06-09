import { queryIpRiskRecords } from "../api/security-risk.api";
import { SecurityRiskTablePage } from "../components/SecurityRiskTablePage";
import type { IpRiskRecord } from "../types/security-risk.types";
import { labelRiskLevel } from "@/shared/i18n/business-labels";

export function IpRiskPage() {
  return (
    <SecurityRiskTablePage<IpRiskRecord>
      title="IP 风控"
      description="查看真实客户端 IP 的风险画像、请求频率和拦截情况。"
      load={queryIpRiskRecords}
      columns={[
        { key: "ip", title: "IP", render: (item) => item.ip },
        { key: "tenant", title: "租户", render: (item) => item.tenantId ?? "-" },
        { key: "risk", title: "风险", render: (item) => labelRiskLevel(item.riskLevel) },
        { key: "requests", title: "请求数", render: (item) => item.requestCount },
        { key: "blocked", title: "拦截数", render: (item) => item.blockedCount },
        { key: "lastSeen", title: "最后出现时间", render: (item) => new Date(item.lastSeenAt).toLocaleString() }
      ]}
    />
  );
}
