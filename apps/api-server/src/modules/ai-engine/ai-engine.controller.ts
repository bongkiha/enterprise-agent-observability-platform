import type { Request, Response } from "express";
import { sendSuccess } from "../../middlewares/response.middleware";
import { aiEngineService } from "./ai-engine.service";

// Test controller exposes a mock engine path so integrations can verify trace and risk output early.
export async function mockRunAgentTask(req: Request, res: Response) {
  sendSuccess(res, await aiEngineService.runAgentTask(req.body, String(res.locals.requestId), "mock"));
}

// Cloud controller uses the configured provider while preserving the same governance response shape.
export async function cloudRunAgentTask(req: Request, res: Response) {
  sendSuccess(res, await aiEngineService.runAgentTask(req.body, String(res.locals.requestId), "cloud"));
}

export function getCloudConfig(_req: Request, res: Response) {
  sendSuccess(res, aiEngineService.getCloudConfig());
}

export function updateCloudConfig(req: Request, res: Response) {
  sendSuccess(res, aiEngineService.updateCloudConfig(req.body, String(res.locals.requestId)));
}
