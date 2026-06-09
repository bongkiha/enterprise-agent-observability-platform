import type { NextFunction, Response } from "express";
import { AppError } from "../../../middlewares/error.middleware";
import { requireAuthContext, type RequestWithAuth } from "../../auth/guards/auth.middleware";
import { rbacService } from "../rbac.service";

// RBAC middleware is the real authorization boundary; frontend hiding is only user experience.
export function requirePermission(permissionCode: string) {
  return async (req: RequestWithAuth, _res: Response, next: NextFunction) => {
    try {
      const auth = requireAuthContext(req);
      const allowed = await rbacService.hasPermission(auth.tenantId, auth.userId, permissionCode);

      if (!allowed) {
        next(new AppError("RBAC_403", "Forbidden", 403));
        return;
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}

