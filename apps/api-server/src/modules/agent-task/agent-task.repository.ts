import type { EntityManager } from "typeorm";
import { AppDataSource } from "../../config/data-source";
import { AppError } from "../../middlewares/error.middleware";
import { AgentTask } from "./entities/agent-task.entity";
import { AgentTaskStateLog } from "./entities/agent-task-state-log.entity";
import { AgentTaskStatus } from "./enums/agent-task-status.enum";

export interface CreateAgentTaskRecord {
  tenantId: string;
  agentId: string;
  agentVersionId?: string;
  operatorId: string;
  prompt: string;
  traceId?: string;
  requestId: string;
}

export interface StateTransitionRecord {
  taskId: string;
  tenantId: string;
  fromStatus: AgentTaskStatus | null;
  toStatus: AgentTaskStatus;
  operatorId: string;
  reason?: string;
  requestId: string;
  metadata?: Record<string, unknown>;
  patch?: Partial<AgentTask>;
}

export interface AgentTaskRepositoryPort {
  createTask(input: CreateAgentTaskRecord): Promise<AgentTask>;
  findTask(tenantId: string, taskId: string): Promise<AgentTask | null>;
  transitionTask(input: StateTransitionRecord): Promise<AgentTask>;
}

// AgentTaskRepository keeps task updates and state logs in one transaction for audit consistency.
export class AgentTaskRepository implements AgentTaskRepositoryPort {
  async createTask(input: CreateAgentTaskRecord): Promise<AgentTask> {
    return AppDataSource.transaction(async (manager) => {
      const taskRepo = manager.getRepository(AgentTask);
      const task = await taskRepo.save(
        taskRepo.create({
          tenantId: input.tenantId,
          agentId: input.agentId,
          agentVersionId: input.agentVersionId ?? null,
          operatorId: input.operatorId,
          prompt: input.prompt,
          traceId: input.traceId ?? null,
          status: AgentTaskStatus.CREATED
        })
      );

      await this.writeStateLog(manager, {
        taskId: task.id,
        tenantId: task.tenantId,
        fromStatus: null,
        toStatus: AgentTaskStatus.CREATED,
        operatorId: input.operatorId,
        reason: "task_created",
        requestId: input.requestId
      });

      return task;
    });
  }

  async findTask(tenantId: string, taskId: string): Promise<AgentTask | null> {
    return AppDataSource.getRepository(AgentTask).findOne({ where: { tenantId, id: taskId } });
  }

  async transitionTask(input: StateTransitionRecord): Promise<AgentTask> {
    return AppDataSource.transaction(async (manager) => {
      const taskRepo = manager.getRepository(AgentTask);
      const task = await taskRepo.findOne({ where: { tenantId: input.tenantId, id: input.taskId } });
      if (!task) {
        throw new AppError("AGENT_TASK_NOT_FOUND", "Agent task not found", 404);
      }

      task.status = input.toStatus;
      Object.assign(task, input.patch ?? {});
      const saved = await taskRepo.save(task);

      await this.writeStateLog(manager, input);
      return saved;
    });
  }

  private async writeStateLog(manager: EntityManager, input: StateTransitionRecord): Promise<void> {
    const logRepo = manager.getRepository(AgentTaskStateLog);
    await logRepo.save(
      logRepo.create({
        tenantId: input.tenantId,
        taskId: input.taskId,
        fromStatus: input.fromStatus,
        toStatus: input.toStatus,
        operatorId: input.operatorId,
        reason: input.reason ?? null,
        requestId: input.requestId,
        metadata: input.metadata ?? null
      })
    );
  }
}

