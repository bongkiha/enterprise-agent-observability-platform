export type RiskTargetType = "IP" | "DEVICE" | "USER" | "TENANT";
export type RiskLevel = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

export interface PageResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface SecurityRiskQuery {
  tenantId?: string;
  keyword?: string;
  status?: string;
  targetType?: string;
  riskLevel?: string;
  page: number;
  pageSize: number;
}

export interface IpRiskRecord {
  id: string;
  tenantId: string | null;
  ip: string;
  userAgent: string | null;
  requestCount: number;
  blockedCount: number;
  riskLevel: RiskLevel;
  lastSeenAt: string;
}

export interface DeviceFingerprint {
  id: string;
  fingerprintId: string;
  tenantId: string | null;
  userId: string | null;
  platform: string | null;
  deviceModel: string | null;
  osVersion: string | null;
  appVersion: string | null;
  riskLevel: RiskLevel;
  firstSeenAt: string;
  lastSeenAt: string;
}

export interface ListEntry {
  id: string;
  tenantId: string | null;
  targetType: RiskTargetType;
  targetValue: string;
  reason: string;
  enabled: boolean;
  expiresAt: string | null;
  rateLimitFactor?: number;
  requiresApproval?: boolean;
  createdBy: string;
  createdAt: string;
}

export interface RiskHitLog {
  id: string;
  tenantId: string | null;
  userId: string | null;
  ip: string;
  deviceFingerprint: string | null;
  action: string;
  riskLevel: RiskLevel;
  apiPath: string;
  method: string;
  requestId: string;
  reason: string | null;
  createdAt: string;
}

export interface ListEntryPayload {
  tenantId?: string;
  targetType: RiskTargetType;
  targetValue: string;
  reason: string;
  enabled?: boolean;
  expiresAt?: string;
  rateLimitFactor?: number;
  requiresApproval?: boolean;
}
