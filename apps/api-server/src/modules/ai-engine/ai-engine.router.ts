import { Router, type Router as ExpressRouter } from "express";
import {
  cloudRunAgentTask,
  getCloudConfig,
  mockRunAgentTask,
  updateCloudConfig
} from "./ai-engine.controller";

export const aiEngineRouter: ExpressRouter = Router();

// This endpoint is a temporary integration probe before the full Agent Task module is implemented.
aiEngineRouter.post("/mock-run", mockRunAgentTask);
aiEngineRouter.post("/cloud-run", cloudRunAgentTask);
aiEngineRouter.get("/cloud-config", getCloudConfig);
aiEngineRouter.put("/cloud-config", updateCloudConfig);
