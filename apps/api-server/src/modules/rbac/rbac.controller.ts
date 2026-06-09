import type { Response } from "express";
import { sendSuccess } from "../../middlewares/response.middleware";
import { requireAuthContext, type RequestWithAuth } from "../auth/guards/auth.middleware";
import { rbacService } from "./rbac.service";

// RBAC controllers expose the current user's authorization model for route guards and menus.
export async function myPermissions(req: RequestWithAuth, res: Response) {
  const auth = requireAuthContext(req);
  sendSuccess(res, {
    permissions: await rbacService.getPermissionCodes(auth.tenantId, auth.userId)
  });
}

export async function myMenus(req: RequestWithAuth, res: Response) {
  const auth = requireAuthContext(req);
  sendSuccess(res, {
    menus: await rbacService.getMenus(auth.tenantId, auth.userId)
  });
}

