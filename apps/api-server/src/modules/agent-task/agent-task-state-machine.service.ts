import { AppError } from "../../middlewares/error.middleware";
import { recordAgentTaskTransition } from "../../middlewares/metrics.middleware";
import { broadcastAgentTaskStatusChanged } from "../../providers/websocket.provider";
import { writeAuditLog } from "../audit/audit.service";
import {
  AgentTaskRepository,
  type AgentTaskRepositoryPort
} from "./agent-task.repository";
import type {
  CompleteAgentTaskDto,
  CreateAgentTaskDto,
  FailAgentTaskDto,
  TransitionAgentTaskDto
} from "./dto/agent-task.dto";
import { AgentTask } from "./entities/agent-task.entity";
import { AgentTaskStatus } from "./enums/agent-task-status.enum";

const allowedTransitions: Record<AgentTaskStatus, AgentTaskStatus[]> = {
  [AgentTaskStatus.CREATED]: [AgentTaskStatus.RUNNING, AgentTaskStatus.CANCELLED],
  [AgentTaskStatus.RUNNING]: [
    AgentTaskStatus.TOOL_CALLING,
    AgentTaskStatus.COMPLETED,
    AgentTaskStatus.FAILED,
    AgentTaskStatus.CANCELLED
  ],
  [AgentTaskStatus.TOOL_CALLING]: [
    AgentTaskStatus.RUNNING,
    AgentTaskStatus.WAITING_APPROVAL,
    AgentTaskStatus.FAILED
  ],
  [AgentTaskStatus.WAITING_APPROVAL]: [
    AgentTaskStatus.APPROVED,
    AgentTaskStatus.REJECTED,
    AgentTaskStatus.CANCELLED,
    AgentTaskStatus.FAILED
  ],
  [AgentTaskStatus.APPROVED]: [
    AgentTaskStatus.RUNNING,
    AgentTaskStatus.COMPLETED,
    AgentTaskStatus.FAILED,
    AgentTaskStatus.CANCELLED
  ],
  [AgentTaskStatus.COMPLETED]: [],
  [AgentTaskStatus.FAILED]: [],
  [AgentTaskStatus.BLOCKED]: [],
  [AgentTaskStatus.REJECTED]: [],
  [AgentTaskStatus.CANCELLED]: []
};

// AgentTaskStateMachine is the only service allowed to mutate task status.
export class AgentTaskStateMachine {
  constructor(private readonly repository: AgentTaskRepositoryPort = new AgentTaskRepository()) {}

  async createTask(input: CreateAgentTaskDto, requestId: string): Promise<AgentTask> {
    this.assertCreateInput(input);
    const task = await this.repository.createTask({ ...input, requestId });
    recordAgentTaskTransition(task.status);
    this.audit(task, "AGENT_TASK_CREATE", requestId, input.operatorId);
    this.pushTaskStatus(task, input.operatorId);
    return task;
  }

  async startTask(taskId: string, input: TransitionAgentTaskDto, requestId: string): Promise<AgentTask> {
    return this.transition(taskId, input, requestId, AgentTaskStatus.RUNNING, "AGENT_TASK_START");
  }

  async enterToolCalling(
    taskId: string,
    input: TransitionAgentTaskDto,
    requestId: string
  ): Promise<AgentTask> {
    return this.transition(
      taskId,
      input,
      requestId,
      AgentTaskStatus.TOOL_CALLING,
      "AGENT_TASK_ENTER_TOOL_CALLING"
    );
  }

  async enterWaitingApproval(
    taskId: string,
    input: TransitionAgentTaskDto,
    requestId: string
  ): Promise<AgentTask> {
    return this.transition(
      taskId,
      input,
      requestId,
      AgentTaskStatus.WAITING_APPROVAL,
      "AGENT_TASK_ENTER_WAITING_APPROVAL"
    );
  }

  async approveTask(
    taskId: string,
    input: TransitionAgentTaskDto,
    requestId: string
  ): Promise<AgentTask> {
    return this.transition(taskId, input, requestId, AgentTaskStatus.APPROVED, "AGENT_TASK_APPROVE");
  }

  async rejectTask(
    taskId: string,
    input: TransitionAgentTaskDto,
    requestId: string
  ): Promise<AgentTask> {
    return this.transition(taskId, input, requestId, AgentTaskStatus.REJECTED, "AGENT_TASK_REJECT");
  }

  async completeTask(
    taskId: string,
    input: CompleteAgentTaskDto,
    requestId: string
  ): Promise<AgentTask> {
    return this.transition(taskId, input, requestId, AgentTaskStatus.COMPLETED, "AGENT_TASK_COMPLETE", {
      resultSummary: input.resultSummary ?? null
    });
  }

  async failTask(taskId: string, input: FailAgentTaskDto, requestId: string): Promise<AgentTask> {
    if (!input.failureReason) {
      throw new AppError("VALIDATION_ERROR", "failureReason is required", 400);
    }

    return this.transition(taskId, input, requestId, AgentTaskStatus.FAILED, "AGENT_TASK_FAIL", {
      failureReason: input.failureReason
    });
  }

  async cancelTask(
    taskId: string,
    input: TransitionAgentTaskDto,
    requestId: string
  ): Promise<AgentTask> {
    return this.transition(taskId, input, requestId, AgentTaskStatus.CANCELLED, "AGENT_TASK_CANCEL");
  }

  validateTransition(fromStatus: AgentTaskStatus, toStatus: AgentTaskStatus): void {
    if (!allowedTransitions[fromStatus].includes(toStatus)) {
      throw new AppError(
        "AGENT_TASK_INVALID_TRANSITION",
        `Cannot transition agent task from ${fromStatus} to ${toStatus}`,
        409
      );
    }
  }

  private async transition(
    taskId: string,
    input: TransitionAgentTaskDto,
    requestId: string,
    toStatus: AgentTaskStatus,
    auditAction: string,
    patch?: Partial<AgentTask>
  ): Promise<AgentTask> {
    this.assertTransitionInput(taskId, input);
    const task = await this.repository.findTask(input.tenantId, taskId);
    if (!task) {
      throw new AppError("AGENT_TASK_NOT_FOUND", "Agent task not found", 404);
    }

    this.validateTransition(task.status, toStatus);
    const saved = await this.repository.transitionTask({
      taskId,
      tenantId: input.tenantId,
      fromStatus: task.status,
      toStatus,
      operatorId: input.operatorId,
      reason: input.reason,
      requestId,
      metadata: input.metadata,
      patch
    });

    recordAgentTaskTransition(saved.status);
    this.audit(saved, auditAction, requestId, input.operatorId);
    this.pushTaskStatus(saved, input.operatorId);
    return saved;
  }

  private assertCreateInput(input: CreateAgentTaskDto): void {
    for (const field of ["tenantId", "agentId", "operatorId", "prompt"] as const) {
      if (!input[field]) {
        throw new AppError("VALIDATION_ERROR", `${field} is required`, 400);
      }
    }
  }

  private assertTransitionInput(taskId: string, input: TransitionAgentTaskDto): void {
    if (!taskId) {
      throw new AppError("VALIDATION_ERROR", "taskId is required", 400);
    }

    for (const field of ["tenantId", "operatorId"] as const) {
      if (!input[field]) {
        throw new AppError("VALIDATION_ERROR", `${field} is required`, 400);
      }
    }
  }

  private audit(task: AgentTask, action: string, requestId: string, operatorId: string): void {
    writeAuditLog({
      tenantId: task.tenantId,
      operatorId,
      action,
      resourceType: "agent_task",
      resourceId: task.id,
      requestId,
      result: "SUCCESS"
    });
  }

  private pushTaskStatus(task: AgentTask, userId: string): void {
    broadcastAgentTaskStatusChanged({
      tenantId: task.tenantId,
      userId,
      taskId: task.id,
      agentId: task.agentId,
      status: task.status
    });
  }
}

export const agentTaskStateMachine = new AgentTaskStateMachine();
