export type RiskTargetType = "IP" | "DEVICE" | "USER" | "TENANT";
export type RiskLevel = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type ListType = "blacklist" | "graylist";

export interface QuerySecurityRiskDto {
  tenantId?: string;
  keyword?: string;
  status?: string;
  targetType?: RiskTargetType;
  riskLevel?: RiskLevel;
  page?: number;
  pageSize?: number;
}

export interface UpsertListEntryDto {
  tenantId?: string;
  targetType: RiskTargetType;
  targetValue: string;
  reason: string;
  enabled?: boolean;
  expiresAt?: string;
  rateLimitFactor?: number;
  requiresApproval?: boolean;
}

export interface RiskRuleDto {
  name: string;
  scope: "IP" | "DEVICE" | "USER" | "API";
  riskLevel: RiskLevel;
  action: "LOG" | "GRAYLIST" | "BLACKLIST" | "APPROVAL";
  conditions?: Record<string, unknown>;
  enabled?: boolean;
}

export interface PageResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface SecurityContext {
  ip: string;
  trustedProxyUsed: boolean;
  deviceFingerprint?: string;
  graylisted: boolean;
  requiresApproval: boolean;
  rateLimitFactor: number;
}
