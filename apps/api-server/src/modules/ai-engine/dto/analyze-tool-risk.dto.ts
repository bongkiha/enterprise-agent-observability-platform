export interface AnalyzeToolRiskInput {
  tenantId: string;
  agentId: string;
  taskId: string;
  traceId: string;
  toolName: string;
  inputDigest: string;
  operatorId: string;
  containsSensitiveData?: boolean;
}

export interface AnalyzeToolRiskResult {
  riskLevel: "LOW" | "MEDIUM" | "HIGH";
  sensitiveDataHit: boolean;
  approvalRequired: boolean;
  reasons: string[];
}

