import pino from "pino";
import pinoHttp from "pino-http";
import { loadConfig } from "../config/env";

const config = loadConfig();

// Pino creates structured logs that can be correlated by requestId, tenantId, and module action.
export const logger = pino({
  name: config.serviceName,
  level: config.logLevel,
  base: {
    service: config.serviceName,
    env: config.nodeEnv
  }
});

// HTTP logging attaches the platform requestId to every access log entry.
export const httpLogger = pinoHttp({
  logger,
  genReqId: (req) => String(req.headers["x-request-id"] ?? crypto.randomUUID()),
  customProps: (req, res) => {
    const auth = (req as typeof req & { auth?: { tenantId?: string; userId?: string } }).auth;
    return {
      requestId: (res as typeof res & { locals?: { requestId?: string } }).locals?.requestId,
      tenantId: auth?.tenantId,
      userId: auth?.userId,
      module: "http",
      action: "HTTP_REQUEST"
    };
  }
});
