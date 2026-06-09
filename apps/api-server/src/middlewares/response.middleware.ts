import type { NextFunction, Request, Response } from "express";
import type { ApiResponse } from "@enterprise/shared-types";

// The response middleware reserves the place for future response metadata and keeps the pipeline explicit.
export function responseMiddleware(_req: Request, res: Response, next: NextFunction) {
  res.setHeader("x-response-shape", "unified");
  next();
}

// Controllers call this helper so every public API returns the same contract.
export function sendSuccess<TData>(res: Response, data: TData, message = "success") {
  const body: ApiResponse<TData> = {
    code: 0,
    message,
    data,
    requestId: String(res.locals.requestId)
  };

  return res.json(body);
}
