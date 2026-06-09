import type { Request, Response } from "express";
import { sendSuccess } from "../../middlewares/response.middleware";
import { requireAuthContext, type RequestWithAuth } from "../auth/guards/auth.middleware";
import { approvalService } from "./approval.service";

function pageQuery(req: Request) {
  return {
    status: req.query.status ? String(req.query.status) : undefined,
    page: req.query.page ? Number(req.query.page) : undefined,
    pageSize: req.query.pageSize ? Number(req.query.pageSize) : undefined
  };
}

export async function createApprovalTask(req: RequestWithAuth, res: Response) {
  const auth = requireAuthContext(req);
  sendSuccess(res, await approvalService.createApprovalTask(req.body, { tenantId: auth.tenantId, userId: auth.userId, requestId: String(res.locals.requestId) }));
}

export async function queryApprovalTasks(req: RequestWithAuth, res: Response) {
  const auth = requireAuthContext(req);
  sendSuccess(res, await approvalService.queryApprovalTasks(auth.tenantId, pageQuery(req)));
}

export async function getApprovalDetail(req: RequestWithAuth, res: Response) {
  const auth = requireAuthContext(req);
  sendSuccess(res, await approvalService.getApprovalDetail(auth.tenantId, String(req.params.id)));
}

export async function approveTask(req: RequestWithAuth, res: Response) {
  const auth = requireAuthContext(req);
  sendSuccess(res, await approvalService.approveTask(auth.tenantId, String(req.params.id), req.body, auth.userId, String(res.locals.requestId)));
}

export async function rejectTask(req: RequestWithAuth, res: Response) {
  const auth = requireAuthContext(req);
  sendSuccess(res, await approvalService.rejectTask(auth.tenantId, String(req.params.id), req.body, auth.userId, String(res.locals.requestId)));
}

export async function createSecurityTicket(req: RequestWithAuth, res: Response) {
  const auth = requireAuthContext(req);
  sendSuccess(res, await approvalService.createSecurityTicket(req.body, { tenantId: auth.tenantId, userId: auth.userId, requestId: String(res.locals.requestId) }));
}

export async function createTicketFromRiskEvent(req: RequestWithAuth, res: Response) {
  const auth = requireAuthContext(req);
  sendSuccess(res, await approvalService.createTicketFromRiskEvent(req.body, { tenantId: auth.tenantId, userId: auth.userId, requestId: String(res.locals.requestId) }));
}

export async function querySecurityTickets(req: RequestWithAuth, res: Response) {
  const auth = requireAuthContext(req);
  sendSuccess(res, await approvalService.querySecurityTickets(auth.tenantId, pageQuery(req)));
}

export async function getTicketDetail(req: RequestWithAuth, res: Response) {
  const auth = requireAuthContext(req);
  sendSuccess(res, await approvalService.getTicketDetail(auth.tenantId, String(req.params.id)));
}

export async function transitionTicket(req: RequestWithAuth, res: Response) {
  const auth = requireAuthContext(req);
  sendSuccess(res, await approvalService.transitionTicket(auth.tenantId, String(req.params.id), req.body, auth.userId, String(res.locals.requestId)));
}
