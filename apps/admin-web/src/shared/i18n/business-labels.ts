const riskLevelLabels: Record<string, string> = {
  LOW: "低",
  MEDIUM: "中",
  HIGH: "高",
  CRITICAL: "严重"
};

const approvalStatusLabels: Record<string, string> = {
  PENDING: "待审批",
  APPROVED: "已通过",
  REJECTED: "已拒绝",
  EXPIRED: "已过期",
  CANCELLED: "已取消"
};

const ticketStatusLabels: Record<string, string> = {
  OPEN: "待处理",
  ASSIGNED: "已分派",
  PROCESSING: "处理中",
  WAITING_REVIEW: "待复核",
  REJECTED: "已拒绝",
  ESCALATED: "已升级",
  CLOSED: "已关闭"
};

const priorityLabels: Record<string, string> = {
  LOW: "低",
  MEDIUM: "中",
  HIGH: "高",
  CRITICAL: "严重"
};

const reconciliationStatusLabels: Record<string, string> = {
  OPEN: "待处理",
  FIXED: "已修复",
  IGNORED: "已忽略"
};

const reconciliationTypeLabels: Record<string, string> = {
  MISMATCH: "不一致",
  ROLLBACK: "回滚",
  MANUAL_SYNC: "手动同步"
};

const targetTypeLabels: Record<string, string> = {
  IP: "IP",
  DEVICE: "设备",
  USER: "用户",
  TENANT: "租户"
};

export function labelRiskLevel(value?: string | null): string {
  return labelFrom(riskLevelLabels, value);
}

export function labelApprovalStatus(value?: string | null): string {
  return labelFrom(approvalStatusLabels, value);
}

export function labelTicketStatus(value?: string | null): string {
  return labelFrom(ticketStatusLabels, value);
}

export function labelPriority(value?: string | null): string {
  return labelFrom(priorityLabels, value);
}

export function labelReconciliationStatus(value?: string | null): string {
  return labelFrom(reconciliationStatusLabels, value);
}

export function labelReconciliationType(value?: string | null): string {
  return labelFrom(reconciliationTypeLabels, value);
}

export function labelTargetType(value?: string | null): string {
  return labelFrom(targetTypeLabels, value);
}

function labelFrom(labels: Record<string, string>, value?: string | null): string {
  return value ? labels[value] ?? value : "-";
}
