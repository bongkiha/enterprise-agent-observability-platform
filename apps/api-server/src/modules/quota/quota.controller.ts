import type { Request, Response } from "express";
import { sendSuccess } from "../../middlewares/response.middleware";
import { requireAuthContext, type RequestWithAuth } from "../auth/guards/auth.middleware";
import { quotaService } from "./quota.service";

// Controllers expose quota commands while all consistency logic stays inside QuotaService.
export async function deductQuota(req: Request, res: Response) {
  sendSuccess(res, await quotaService.deductQuota(req.body, String(res.locals.requestId)));
}

export async function queryTenantQuota(req: Request, res: Response) {
  sendSuccess(res, await quotaService.queryTenantQuota(String(req.params.tenantId)));
}

export async function rollbackQuota(req: RequestWithAuth, res: Response) {
  const auth = requireAuthContext(req);
  sendSuccess(res, await quotaService.rollbackQuota(req.body, auth.userId));
}

export async function reconcileQuota(req: RequestWithAuth, res: Response) {
  const auth = requireAuthContext(req);
  sendSuccess(
    res,
    await quotaService.reconcileQuota(req.body, String(res.locals.requestId), auth.userId)
  );
}

export async function queryReconciliationLogs(req: RequestWithAuth, res: Response) {
  sendSuccess(
    res,
    await quotaService.queryReconciliationLogs({
      tenantId: req.query.tenantId ? String(req.query.tenantId) : undefined,
      status: req.query.status as never,
      type: req.query.type as never,
      page: req.query.page ? Number(req.query.page) : undefined,
      pageSize: req.query.pageSize ? Number(req.query.pageSize) : undefined
    })
  );
}

export async function handleReconciliationLog(req: RequestWithAuth, res: Response) {
  const auth = requireAuthContext(req);
  sendSuccess(
    res,
    await quotaService.handleReconciliationLog(
      String(req.params.id),
      req.body,
      auth.userId,
      String(res.locals.requestId)
    )
  );
}
