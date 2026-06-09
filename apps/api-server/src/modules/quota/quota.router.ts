import { Router, type Router as ExpressRouter } from "express";
import { authMiddleware } from "../auth/guards/auth.middleware";
import {
  deductQuota,
  handleReconciliationLog,
  queryReconciliationLogs,
  queryTenantQuota,
  reconcileQuota,
  rollbackQuota
} from "./quota.controller";

export const quotaRouter: ExpressRouter = Router();

// Quota APIs are the synchronous boundary for AI invocation quota checks.
quotaRouter.post("/deduct", deductQuota);
quotaRouter.get("/tenants/:tenantId", queryTenantQuota);
quotaRouter.get("/reconciliation-logs", authMiddleware, queryReconciliationLogs);
quotaRouter.post("/reconcile", authMiddleware, reconcileQuota);
quotaRouter.post("/rollback", authMiddleware, rollbackQuota);
quotaRouter.post("/reconciliation-logs/:id/handle", authMiddleware, handleReconciliationLog);
