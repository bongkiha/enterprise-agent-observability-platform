export interface GenerateAuditReportInput {
  tenantId: string;
  agentId: string;
  taskId: string;
  traceId: string;
  operatorId: string;
  summary: string;
}

export interface GenerateAuditReportResult {
  reportId: string;
  traceId: string;
  generatedAt: string;
  summary: string;
  recommendations: string[];
}

