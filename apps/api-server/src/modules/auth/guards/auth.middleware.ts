import type { NextFunction, Request, Response } from "express";
import { AppError } from "../../../middlewares/error.middleware";
import { authTokenService } from "../auth-token.service";
import type { AuthContext } from "../types/auth-context";

export type RequestWithAuth = Request & { auth?: AuthContext };

// Auth middleware verifies JWT and attaches tenant/user context for downstream RBAC and audit logic.
export function authMiddleware(req: RequestWithAuth, _res: Response, next: NextFunction) {
  const authorization = req.header("authorization");
  const token = authorization?.startsWith("Bearer ") ? authorization.slice("Bearer ".length) : null;

  if (!token) {
    next(new AppError("AUTH_401", "Unauthorized", 401));
    return;
  }

  try {
    const claims = authTokenService.verifyAccessToken(token);
    req.auth = {
      userId: claims.sub,
      tenantId: claims.tenantId,
      tokenJti: claims.jti
    };
    next();
  } catch {
    next(new AppError("AUTH_401", "Unauthorized", 401));
  }
}

export function requireAuthContext(req: RequestWithAuth): AuthContext {
  if (!req.auth) {
    throw new AppError("AUTH_401", "Unauthorized", 401);
  }

  return req.auth;
}

