import type { Request, Response } from "express";
import { sendSuccess } from "../../middlewares/response.middleware";
import { requireAuthContext, type RequestWithAuth } from "../auth/guards/auth.middleware";
import { securityRiskService } from "./security-risk.service";

function query(req: Request) {
  return {
    tenantId: req.query.tenantId ? String(req.query.tenantId) : undefined,
    keyword: req.query.keyword ? String(req.query.keyword) : undefined,
    status: req.query.status ? String(req.query.status) : undefined,
    targetType: req.query.targetType as never,
    riskLevel: req.query.riskLevel as never,
    page: req.query.page ? Number(req.query.page) : undefined,
    pageSize: req.query.pageSize ? Number(req.query.pageSize) : undefined
  };
}

export async function listIpRiskRecords(req: Request, res: Response) {
  sendSuccess(res, await securityRiskService.queryIpRiskRecords(query(req)));
}

export async function listDeviceFingerprints(req: Request, res: Response) {
  sendSuccess(res, await securityRiskService.queryDeviceFingerprints(query(req)));
}

export async function listBlacklist(req: Request, res: Response) {
  sendSuccess(res, await securityRiskService.queryBlacklist(query(req)));
}

export async function listGraylist(req: Request, res: Response) {
  sendSuccess(res, await securityRiskService.queryGraylist(query(req)));
}

export async function listRiskHitLogs(req: Request, res: Response) {
  sendSuccess(res, await securityRiskService.queryRiskHitLogs(query(req)));
}

export async function listRiskRules(req: Request, res: Response) {
  sendSuccess(res, await securityRiskService.queryRiskRules(query(req)));
}

export async function createBlacklist(req: RequestWithAuth, res: Response) {
  const auth = requireAuthContext(req);
  sendSuccess(
    res,
    await securityRiskService.createListEntry(
      "blacklist",
      req.body,
      auth.userId,
      String(res.locals.requestId)
    )
  );
}

export async function createGraylist(req: RequestWithAuth, res: Response) {
  const auth = requireAuthContext(req);
  sendSuccess(
    res,
    await securityRiskService.createListEntry(
      "graylist",
      req.body,
      auth.userId,
      String(res.locals.requestId)
    )
  );
}

export async function updateBlacklist(req: RequestWithAuth, res: Response) {
  const auth = requireAuthContext(req);
  sendSuccess(
    res,
    await securityRiskService.updateListEntry(
      "blacklist",
      String(req.params.id),
      req.body,
      auth.userId,
      String(res.locals.requestId)
    )
  );
}

export async function updateGraylist(req: RequestWithAuth, res: Response) {
  const auth = requireAuthContext(req);
  sendSuccess(
    res,
    await securityRiskService.updateListEntry(
      "graylist",
      String(req.params.id),
      req.body,
      auth.userId,
      String(res.locals.requestId)
    )
  );
}

export async function deleteBlacklist(req: RequestWithAuth, res: Response) {
  const auth = requireAuthContext(req);
  sendSuccess(
    res,
    await securityRiskService.disableListEntry(
      "blacklist",
      String(req.params.id),
      auth.userId,
      String(res.locals.requestId)
    )
  );
}

export async function deleteGraylist(req: RequestWithAuth, res: Response) {
  const auth = requireAuthContext(req);
  sendSuccess(
    res,
    await securityRiskService.disableListEntry(
      "graylist",
      String(req.params.id),
      auth.userId,
      String(res.locals.requestId)
    )
  );
}
