import { Router, type Router as ExpressRouter } from "express";
import {
  approveTask,
  cancelTask,
  completeTask,
  createTask,
  enterToolCalling,
  enterWaitingApproval,
  failTask,
  rejectTask,
  startTask
} from "./agent-task.controller";

export const agentTaskRouter: ExpressRouter = Router();

// Agent task APIs expose explicit commands so clients cannot write task status directly.
agentTaskRouter.post("/", createTask);
agentTaskRouter.post("/:taskId/start", startTask);
agentTaskRouter.post("/:taskId/enter-tool-calling", enterToolCalling);
agentTaskRouter.post("/:taskId/enter-waiting-approval", enterWaitingApproval);
agentTaskRouter.post("/:taskId/approve", approveTask);
agentTaskRouter.post("/:taskId/reject", rejectTask);
agentTaskRouter.post("/:taskId/complete", completeTask);
agentTaskRouter.post("/:taskId/fail", failTask);
agentTaskRouter.post("/:taskId/cancel", cancelTask);

