import type { NextFunction, Response } from "express";
import type { RequestWithAuth } from "../../auth/guards/auth.middleware";
import { securityRiskService } from "../security-risk.service";

const skippedPrefixes = ["/api/health", "/api/metrics"];

// Security risk middleware is the runtime boundary for IP/device/list/rate-limit enforcement.
export async function securityRiskMiddleware(req: RequestWithAuth, _res: Response, next: NextFunction) {
  if (skippedPrefixes.some((prefix) => req.path.startsWith(prefix))) {
    next();
    return;
  }

  try {
    await securityRiskService.inspectRequest(req);
    next();
  } catch (error) {
    next(error);
  }
}
