import type {
  AnalyzeToolRiskInput,
  AnalyzeToolRiskResult
} from "../dto/analyze-tool-risk.dto";
import type {
  GenerateAuditReportInput,
  GenerateAuditReportResult
} from "../dto/generate-audit-report.dto";
import type { RunAgentTaskInput, RunAgentTaskResult } from "../dto/run-agent-task.dto";

// AiEngine is the governance boundary that lets runtime modules switch model providers safely.
export interface AiEngine {
  readonly name: string;
  runAgentTask(input: RunAgentTaskInput): Promise<RunAgentTaskResult>;
  analyzeToolRisk(input: AnalyzeToolRiskInput): Promise<AnalyzeToolRiskResult>;
  generateAuditReport(input: GenerateAuditReportInput): Promise<GenerateAuditReportResult>;
}

