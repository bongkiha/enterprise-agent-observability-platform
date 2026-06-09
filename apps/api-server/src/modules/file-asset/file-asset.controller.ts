import type { Response } from "express";
import { sendSuccess } from "../../middlewares/response.middleware";
import { requireAuthContext, type RequestWithAuth } from "../auth/guards/auth.middleware";
import { fileAssetService } from "./file-asset.service";

function context(req: RequestWithAuth, res: Response) {
  const auth = requireAuthContext(req);
  return { tenantId: auth.tenantId, userId: auth.userId, requestId: String(res.locals.requestId) };
}

function headers(req: RequestWithAuth): Record<string, string | undefined> {
  return {
    "x-file-name": req.header("x-file-name") ?? undefined,
    "x-part-sha256": req.header("x-part-sha256") ?? undefined,
    "content-type": req.header("content-type")?.split(";")[0] ?? undefined
  };
}

function bodyBuffer(req: RequestWithAuth): Buffer {
  return Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
}

export async function uploadLocal(req: RequestWithAuth, res: Response) {
  sendSuccess(res, await fileAssetService.uploadLocal(bodyBuffer(req), headers(req), context(req, res)));
}

export async function uploadImage(req: RequestWithAuth, res: Response) {
  sendSuccess(res, await fileAssetService.uploadImage(bodyBuffer(req), headers(req), context(req, res)));
}

export async function instantUpload(req: RequestWithAuth, res: Response) {
  sendSuccess(res, await fileAssetService.instantUpload(req.body, context(req, res)));
}

export async function initMultipart(req: RequestWithAuth, res: Response) {
  sendSuccess(res, await fileAssetService.initMultipart(req.body, context(req, res)));
}

export async function uploadPart(req: RequestWithAuth, res: Response) {
  sendSuccess(
    res,
    await fileAssetService.uploadPart(
      String(req.params.uploadId),
      Number(req.params.partNumber),
      bodyBuffer(req),
      headers(req),
      context(req, res)
    )
  );
}

export async function completeMultipart(req: RequestWithAuth, res: Response) {
  sendSuccess(res, await fileAssetService.completeMultipart(String(req.params.uploadId), req.body, context(req, res)));
}

export async function bindSecurityTicket(req: RequestWithAuth, res: Response) {
  sendSuccess(res, await fileAssetService.bindSecurityTicket(String(req.params.ticketId), req.body, context(req, res)));
}

export async function bindApprovalTask(req: RequestWithAuth, res: Response) {
  sendSuccess(res, await fileAssetService.bindApprovalTask(String(req.params.approvalTaskId), req.body, context(req, res)));
}
