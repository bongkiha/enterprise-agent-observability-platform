import { AppError } from "../../../middlewares/error.middleware";
import type {
  AnalyzeToolRiskInput,
  AnalyzeToolRiskResult
} from "../dto/analyze-tool-risk.dto";
import type {
  GenerateAuditReportInput,
  GenerateAuditReportResult
} from "../dto/generate-audit-report.dto";
import type { RunAgentTaskInput, RunAgentTaskResult } from "../dto/run-agent-task.dto";
import type { AiEngine } from "./ai-engine.interface";

// LocalModelEngine is reserved for private deployments where prompts cannot leave the tenant boundary.
export class LocalModelEngine implements AiEngine {
  readonly name = "local-model-engine";

  async runAgentTask(_input: RunAgentTaskInput): Promise<RunAgentTaskResult> {
    throw new AppError("AI_ENGINE_NOT_CONFIGURED", "Local model engine is not configured", 501);
  }

  async analyzeToolRisk(_input: AnalyzeToolRiskInput): Promise<AnalyzeToolRiskResult> {
    throw new AppError("AI_ENGINE_NOT_CONFIGURED", "Local model engine is not configured", 501);
  }

  async generateAuditReport(_input: GenerateAuditReportInput): Promise<GenerateAuditReportResult> {
    throw new AppError("AI_ENGINE_NOT_CONFIGURED", "Local model engine is not configured", 501);
  }
}

