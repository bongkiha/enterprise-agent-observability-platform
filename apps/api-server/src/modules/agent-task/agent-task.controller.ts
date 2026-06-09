import type { Request, Response } from "express";
import { sendSuccess } from "../../middlewares/response.middleware";
import { agentTaskStateMachine } from "./agent-task-state-machine.service";

function requestId(res: Response): string {
  return String(res.locals.requestId);
}

function taskId(req: Request): string {
  return String(req.params.taskId);
}

// Controllers translate HTTP commands into state-machine calls without changing status directly.
export async function createTask(req: Request, res: Response) {
  sendSuccess(res, await agentTaskStateMachine.createTask(req.body, requestId(res)));
}

export async function startTask(req: Request, res: Response) {
  sendSuccess(res, await agentTaskStateMachine.startTask(taskId(req), req.body, requestId(res)));
}

export async function enterToolCalling(req: Request, res: Response) {
  sendSuccess(
    res,
    await agentTaskStateMachine.enterToolCalling(taskId(req), req.body, requestId(res))
  );
}

export async function enterWaitingApproval(req: Request, res: Response) {
  sendSuccess(
    res,
    await agentTaskStateMachine.enterWaitingApproval(taskId(req), req.body, requestId(res))
  );
}

export async function approveTask(req: Request, res: Response) {
  sendSuccess(res, await agentTaskStateMachine.approveTask(taskId(req), req.body, requestId(res)));
}

export async function rejectTask(req: Request, res: Response) {
  sendSuccess(res, await agentTaskStateMachine.rejectTask(taskId(req), req.body, requestId(res)));
}

export async function completeTask(req: Request, res: Response) {
  sendSuccess(res, await agentTaskStateMachine.completeTask(taskId(req), req.body, requestId(res)));
}

export async function failTask(req: Request, res: Response) {
  sendSuccess(res, await agentTaskStateMachine.failTask(taskId(req), req.body, requestId(res)));
}

export async function cancelTask(req: Request, res: Response) {
  sendSuccess(res, await agentTaskStateMachine.cancelTask(taskId(req), req.body, requestId(res)));
}
