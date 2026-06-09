import { queryDeviceFingerprints } from "../api/security-risk.api";
import { SecurityRiskTablePage } from "../components/SecurityRiskTablePage";
import type { DeviceFingerprint } from "../types/security-risk.types";
import { labelRiskLevel } from "@/shared/i18n/business-labels";

export function DeviceFingerprintPage() {
  return (
    <SecurityRiskTablePage<DeviceFingerprint>
      title="设备指纹"
      description="查看 Web、Android 与 HarmonyOS 设备身份和可信状态。"
      load={queryDeviceFingerprints}
      columns={[
        { key: "fingerprint", title: "指纹 ID", render: (item) => item.fingerprintId },
        { key: "tenant", title: "租户", render: (item) => item.tenantId ?? "-" },
        { key: "user", title: "用户", render: (item) => item.userId ?? "-" },
        { key: "platform", title: "平台", render: (item) => item.platform ?? "-" },
        { key: "model", title: "型号", render: (item) => item.deviceModel ?? "-" },
        { key: "risk", title: "风险", render: (item) => labelRiskLevel(item.riskLevel) },
        { key: "lastSeen", title: "最后出现时间", render: (item) => new Date(item.lastSeenAt).toLocaleString() }
      ]}
    />
  );
}
