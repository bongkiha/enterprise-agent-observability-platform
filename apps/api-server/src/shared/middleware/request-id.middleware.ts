import type { NextFunction, Request, Response } from "express";
import { randomUUID } from "node:crypto";

// Request IDs make logs, audit records, MQ messages, and frontend errors traceable end to end.
export function requestIdMiddleware(req: Request, res: Response, next: NextFunction) {
  const requestId = req.header("x-request-id") ?? randomUUID();
  res.locals.requestId = requestId;
  res.setHeader("x-request-id", requestId);
  next();
}
