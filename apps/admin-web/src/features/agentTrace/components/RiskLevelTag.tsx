import type { RiskLevel } from "../types/agent-trace.types";
import { labelRiskLevel } from "@/shared/i18n/business-labels";

interface RiskLevelTagProps {
  level: RiskLevel;
}

// RiskLevelTag makes high-risk tool calls scannable in dense audit tables.
export function RiskLevelTag({ level }: RiskLevelTagProps) {
  return <span className={`risk-tag risk-${level.toLowerCase()}`}>{labelRiskLevel(level)}</span>;
}
