import { apiRequest } from "@/api/request";
import type { ApprovalRecord, ApprovalTask, PageResult, SecurityTicket, SecurityTicketLog } from "../types/approval.types";

export function queryApprovalTasks(query: { status?: string; page: number; pageSize: number }) {
  return apiRequest<PageResult<ApprovalTask>>({ method: "GET", url: "/api/approvals/tasks", params: query });
}

export function getApprovalDetail(id: string) {
  return apiRequest<{ task: ApprovalTask; records: ApprovalRecord[] }>({ method: "GET", url: `/api/approvals/tasks/${id}` });
}

export function approveTask(id: string, comment?: string) {
  return apiRequest<ApprovalTask>({ method: "POST", url: `/api/approvals/tasks/${id}/approve`, data: { comment } });
}

export function rejectTask(id: string, comment?: string) {
  return apiRequest<ApprovalTask>({ method: "POST", url: `/api/approvals/tasks/${id}/reject`, data: { comment } });
}

export function querySecurityTickets(query: { status?: string; page: number; pageSize: number }) {
  return apiRequest<PageResult<SecurityTicket>>({ method: "GET", url: "/api/approvals/security-tickets", params: query });
}

export function getTicketDetail(id: string) {
  return apiRequest<{ ticket: SecurityTicket; logs: SecurityTicketLog[] }>({ method: "GET", url: `/api/approvals/security-tickets/${id}` });
}

export function transitionTicket(id: string, data: { status: string; assigneeId?: string; comment?: string }) {
  return apiRequest<SecurityTicket>({ method: "POST", url: `/api/approvals/security-tickets/${id}/transition`, data });
}
