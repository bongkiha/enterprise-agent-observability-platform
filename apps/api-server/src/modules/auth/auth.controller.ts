import type { Request, Response } from "express";
import { sendSuccess } from "../../middlewares/response.middleware";
import { requireAuthContext, type RequestWithAuth } from "./guards/auth.middleware";
import { authService, type RequestMeta } from "./auth.service";

function requestMeta(req: Request): RequestMeta {
  return {
    requestId: String(req.res?.locals.requestId ?? "unknown"),
    ip: req.ip,
    userAgent: req.header("user-agent") ?? undefined
  };
}

// Controllers keep HTTP parsing separate from AuthService business rules.
export async function register(req: Request, res: Response) {
  sendSuccess(res, await authService.register(req.body, requestMeta(req)));
}

export async function passwordLogin(req: Request, res: Response) {
  sendSuccess(res, await authService.loginWithPassword(req.body, requestMeta(req)));
}

export async function sendEmailCode(req: Request, res: Response) {
  sendSuccess(res, await authService.sendEmailCode(req.body));
}

export async function emailCodeLogin(req: Request, res: Response) {
  sendSuccess(res, await authService.loginWithEmailCode(req.body, requestMeta(req)));
}

export async function sendSmsCode(req: Request, res: Response) {
  sendSuccess(res, await authService.sendSmsCode(req.body));
}

export async function smsCodeLogin(req: Request, res: Response) {
  sendSuccess(res, await authService.loginWithSmsCode(req.body, requestMeta(req)));
}

export async function createQrSession(_req: Request, res: Response) {
  sendSuccess(res, authService.createQrSession());
}

export async function getQrSession(req: Request, res: Response) {
  sendSuccess(res, authService.getQrSession(String(req.params.sessionId)));
}

export async function confirmQrSession(req: Request, res: Response) {
  sendSuccess(res, await authService.confirmQrSession(req.body, requestMeta(req)));
}

export async function refreshToken(req: Request, res: Response) {
  sendSuccess(res, await authService.refreshToken(req.body, requestMeta(req)));
}

export async function logout(req: Request, res: Response) {
  sendSuccess(res, await authService.logout(req.body.refreshToken, requestMeta(req)));
}

export async function me(req: RequestWithAuth, res: Response) {
  const auth = requireAuthContext(req);
  sendSuccess(res, await authService.getMe(auth.tenantId, auth.userId));
}
