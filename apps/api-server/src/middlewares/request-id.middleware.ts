import { randomUUID } from "node:crypto";
import type { NextFunction, Request, Response } from "express";

// Request IDs make HTTP logs, audit logs, MQ messages, and client errors traceable as one flow.
export function requestIdMiddleware(req: Request, res: Response, next: NextFunction) {
  const requestId = req.header("x-request-id") ?? randomUUID();
  res.locals.requestId = requestId;
  res.setHeader("x-request-id", requestId);
  next();
}

