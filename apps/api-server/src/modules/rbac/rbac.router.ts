import { Router, type Router as ExpressRouter } from "express";
import { authMiddleware } from "../auth/guards/auth.middleware";
import { myMenus, myPermissions } from "./rbac.controller";

export const rbacRouter: ExpressRouter = Router();

// RBAC read APIs are protected because permission and menu data reveal tenant security posture.
rbacRouter.get("/my-permissions", authMiddleware, myPermissions);
rbacRouter.get("/my-menus", authMiddleware, myMenus);

