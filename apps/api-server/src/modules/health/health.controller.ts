import type { Request, Response } from "express";
import { sendSuccess } from "../../middlewares/response.middleware";
import { getHealthSnapshot } from "./health.service";

// Controllers translate HTTP requests to service calls without embedding business rules.
export function getHealth(req: Request, res: Response) {
  void req;
  sendSuccess(res, getHealthSnapshot());
}
