import { Navigate, Route, Routes } from "react-router-dom";
import { DashboardPage } from "./features/dashboard/pages/DashboardPage";
import { LoginPage } from "./features/auth/pages/LoginPage";
import { AgentTaskPage } from "./features/agentTask/pages/AgentTaskPage";
import { AiEngineConfigPage } from "./features/aiEngine/pages/AiEngineConfigPage";
import { ApprovalCenterPage } from "./features/approval/pages/ApprovalCenterPage";
import { ApprovalDetailPage } from "./features/approval/pages/ApprovalDetailPage";
import { SecurityTicketDetailPage } from "./features/approval/pages/SecurityTicketDetailPage";
import { SecurityTicketListPage } from "./features/approval/pages/SecurityTicketListPage";
import { AgentTraceListPage } from "./features/agentTrace/pages/AgentTraceListPage";
import { ToolCallAuditPage } from "./features/agentTrace/pages/ToolCallAuditPage";
import { TraceDetailPage } from "./features/agentTrace/pages/TraceDetailPage";
import { QuotaConsistencyPage } from "./features/quotaConsistency/pages/QuotaConsistencyPage";
import { BlacklistPage } from "./features/securityRisk/pages/BlacklistPage";
import { DeviceFingerprintPage } from "./features/securityRisk/pages/DeviceFingerprintPage";
import { GraylistPage } from "./features/securityRisk/pages/GraylistPage";
import { IpRiskPage } from "./features/securityRisk/pages/IpRiskPage";
import { RiskHitLogPage } from "./features/securityRisk/pages/RiskHitLogPage";
import { BasicLayout } from "./layouts/BasicLayout";
import { ForbiddenPage } from "./pages/ForbiddenPage";
import { ProtectedRoute } from "./router/ProtectedRoute";

// The initial route points operators to the observability dashboard, the core daily workspace.
export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/403" element={<ForbiddenPage />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <BasicLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="agent-tasks" element={<AgentTaskPage />} />
        <Route path="ai-engine-config" element={<AiEngineConfigPage />} />
        <Route path="approvals" element={<ApprovalCenterPage />} />
        <Route path="approvals/:id" element={<ApprovalDetailPage />} />
        <Route path="security-tickets" element={<SecurityTicketListPage />} />
        <Route path="security-tickets/:id" element={<SecurityTicketDetailPage />} />
        <Route path="agent-traces" element={<AgentTraceListPage />} />
        <Route path="agent-traces/:traceId" element={<TraceDetailPage />} />
        <Route path="tool-call-audit" element={<ToolCallAuditPage />} />
        <Route path="quota-consistency" element={<QuotaConsistencyPage />} />
        <Route path="security/ip-risk" element={<IpRiskPage />} />
        <Route path="security/device-fingerprints" element={<DeviceFingerprintPage />} />
        <Route path="security/blacklist" element={<BlacklistPage />} />
        <Route path="security/graylist" element={<GraylistPage />} />
        <Route path="security/risk-hit-logs" element={<RiskHitLogPage />} />
      </Route>
    </Routes>
  );
}
