import type { NextFunction, Request, Response } from "express";

// The global error handler normalizes failures so clients never depend on framework internals.
export function errorMiddleware(error: Error, req: Request, res: Response, _next: NextFunction) {
  const requestId = String(res.locals.requestId ?? "unknown");
  req.log?.error({ err: error, requestId }, "request failed");
  res.status(500).json({
    code: "SYS_500",
    message: "Internal server error",
    requestId
  });
}
