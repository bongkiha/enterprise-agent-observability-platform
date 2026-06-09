import type { NextFunction, Request, Response } from "express";
import { logger } from "../logger/pino.logger";

export class AppError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly statusCode = 500
  ) {
    super(message);
  }
}

// The global error handler normalizes failures so clients never depend on Express internals.
export function errorMiddleware(error: Error, req: Request, res: Response, _next: NextFunction) {
  const requestId = String(res.locals.requestId ?? "unknown");
  const appError =
    error instanceof AppError ? error : new AppError("SYS_500", "Internal server error", 500);

  logger.error(
    {
      err: error,
      requestId,
      path: req.path,
      method: req.method,
      module: "http"
    },
    "request failed"
  );

  res.status(appError.statusCode).json({
    code: appError.code,
    message: appError.message,
    requestId
  });
}

