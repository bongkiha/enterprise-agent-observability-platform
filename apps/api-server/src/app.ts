import cors from "cors";
import express, { type Express } from "express";
import { httpLogger } from "./logger/pino.logger";
import { errorMiddleware } from "./middlewares/error.middleware";
import { metricsHandler, metricsMiddleware } from "./middlewares/metrics.middleware";
import { requestIdMiddleware } from "./middlewares/request-id.middleware";
import { responseMiddleware } from "./middlewares/response.middleware";
import { agentTaskRouter } from "./modules/agent-task/agent-task.router";
import { agentTraceRouter } from "./modules/agent-trace/agent-trace.router";
import { aiEngineRouter } from "./modules/ai-engine/ai-engine.router";
import { approvalRouter } from "./modules/approval/approval.router";
import { authRouter } from "./modules/auth/auth.router";
import { billingRouter } from "./modules/billing/billing.router";
import { chatRouter } from "./modules/chat/chat.router";
import { fileAssetRouter } from "./modules/file-asset/file-asset.router";
import { edgeNodeRouter } from "./modules/edge-node/edge-node.router";
import { healthRouter } from "./modules/health/health.router";
import { quotaRouter } from "./modules/quota/quota.router";
import { rbacRouter } from "./modules/rbac/rbac.router";
import { securityRiskMiddleware } from "./modules/security-risk/guards/security-risk.middleware";
import { securityRiskRouter } from "./modules/security-risk/security-risk.router";
import "./modules/security-risk/security-risk.types";

// The app factory wires cross-cutting middleware before feature routers for consistent behavior.
export function createApp(): Express {
  const app = express();

  app.use(requestIdMiddleware);
  app.use(httpLogger);
  app.use(metricsMiddleware);
  app.use(responseMiddleware);
  app.use(cors());
  app.use(express.json({ limit: "1mb" }));
  app.use(securityRiskMiddleware);

  app.use("/api/agent-tasks", agentTaskRouter);
  app.use("/api/agent-trace", agentTraceRouter);
  app.use("/api/ai-engine", aiEngineRouter);
  app.use("/api/approvals", approvalRouter);
  app.use("/api/auth", authRouter);
  app.use("/api/billing", billingRouter);
  app.use("/api/chat", chatRouter);
  app.use("/api/files", fileAssetRouter);
  app.use("/api/edge-nodes", edgeNodeRouter);
  app.use("/api/quota", quotaRouter);
  app.use("/api/rbac", rbacRouter);
  app.use("/api/security-risk", securityRiskRouter);
  app.use("/api/health", healthRouter);
  app.get("/metrics", metricsHandler);
  app.get("/api/metrics", metricsHandler);
  app.use(errorMiddleware);

  return app;
}
