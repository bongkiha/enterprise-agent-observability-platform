import { apiRequest } from "@/api/request";
import type {
  ManualReconcilePayload,
  ManualRollbackPayload,
  ReconciliationLog,
  ReconciliationLogPage,
  ReconciliationQuery
} from "../types/quota-consistency.types";

export function queryReconciliationLogs(query: ReconciliationQuery) {
  return apiRequest<ReconciliationLogPage>({
    method: "GET",
    url: "/api/quota/reconciliation-logs",
    params: query
  });
}

export function runManualReconcile(payload: ManualReconcilePayload) {
  return apiRequest<{ checked: number; mismatches: number; fixed: number }>({
    method: "POST",
    url: "/api/quota/reconcile",
    data: payload
  });
}

export function runManualRollback(payload: ManualRollbackPayload) {
  return apiRequest<{ tenantId: string; requestId: string; duplicate: boolean; remaining: number; used: number }>({
    method: "POST",
    url: "/api/quota/rollback",
    data: payload
  });
}

export function handleReconciliationLog(id: string, payload: { status: "FIXED" | "IGNORED"; note?: string }) {
  return apiRequest<ReconciliationLog>({
    method: "POST",
    url: `/api/quota/reconciliation-logs/${id}/handle`,
    data: payload
  });
}
