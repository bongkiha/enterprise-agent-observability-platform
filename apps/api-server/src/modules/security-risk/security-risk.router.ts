import { Router, type Router as ExpressRouter } from "express";
import { authMiddleware } from "../auth/guards/auth.middleware";
import {
  createBlacklist,
  createGraylist,
  deleteBlacklist,
  deleteGraylist,
  listBlacklist,
  listDeviceFingerprints,
  listGraylist,
  listIpRiskRecords,
  listRiskHitLogs,
  listRiskRules,
  updateBlacklist,
  updateGraylist
} from "./security-risk.controller";

export const securityRiskRouter: ExpressRouter = Router();

securityRiskRouter.use(authMiddleware);
securityRiskRouter.get("/ip-risk-records", listIpRiskRecords);
securityRiskRouter.get("/device-fingerprints", listDeviceFingerprints);
securityRiskRouter.get("/blacklist", listBlacklist);
securityRiskRouter.post("/blacklist", createBlacklist);
securityRiskRouter.put("/blacklist/:id", updateBlacklist);
securityRiskRouter.delete("/blacklist/:id", deleteBlacklist);
securityRiskRouter.get("/graylist", listGraylist);
securityRiskRouter.post("/graylist", createGraylist);
securityRiskRouter.put("/graylist/:id", updateGraylist);
securityRiskRouter.delete("/graylist/:id", deleteGraylist);
securityRiskRouter.get("/risk-hit-logs", listRiskHitLogs);
securityRiskRouter.get("/risk-rules", listRiskRules);
