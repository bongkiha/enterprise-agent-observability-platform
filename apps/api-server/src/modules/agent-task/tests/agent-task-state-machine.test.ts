import type { AgentTaskRepositoryPort, StateTransitionRecord } from "../agent-task.repository";
import { AgentTaskStateMachine } from "../agent-task-state-machine.service";
import { AgentTask } from "../entities/agent-task.entity";
import { AgentTaskStatus } from "../enums/agent-task-status.enum";

class InMemoryAgentTaskRepository implements AgentTaskRepositoryPort {
  readonly tasks = new Map<string, AgentTask>();
  readonly logs: StateTransitionRecord[] = [];
  private sequence = 0;

  async createTask(input: Parameters<AgentTaskRepositoryPort["createTask"]>[0]): Promise<AgentTask> {
    const task = this.createTaskRecord({
      id: `task-${++this.sequence}`,
      tenantId: input.tenantId,
      agentId: input.agentId,
      operatorId: input.operatorId,
      prompt: input.prompt,
      status: AgentTaskStatus.CREATED
    });
    this.tasks.set(task.id, task);
    this.logs.push({
      taskId: task.id,
      tenantId: task.tenantId,
      fromStatus: null,
      toStatus: AgentTaskStatus.CREATED,
      operatorId: input.operatorId,
      reason: "task_created",
      requestId: input.requestId
    });
    return task;
  }

  async findTask(tenantId: string, taskId: string): Promise<AgentTask | null> {
    const task = this.tasks.get(taskId);
    return task?.tenantId === tenantId ? task : null;
  }

  async transitionTask(input: StateTransitionRecord): Promise<AgentTask> {
    const task = this.tasks.get(input.taskId);
    if (!task) {
      throw new Error("task not found");
    }

    task.status = input.toStatus;
    Object.assign(task, input.patch ?? {});
    this.logs.push(input);
    return task;
  }

  private createTaskRecord(input: Partial<AgentTask>): AgentTask {
    return {
      id: input.id ?? "task-1",
      tenantId: input.tenantId ?? "tenant-1",
      agentId: input.agentId ?? "agent-1",
      agentVersionId: input.agentVersionId ?? null,
      operatorId: input.operatorId ?? "user-1",
      traceId: input.traceId ?? null,
      status: input.status ?? AgentTaskStatus.CREATED,
      prompt: input.prompt ?? "prompt",
      resultSummary: input.resultSummary ?? null,
      failureReason: input.failureReason ?? null,
      createdAt: new Date(),
      updatedAt: new Date()
    };
  }
}

describe("AgentTaskStateMachine", () => {
  it("creates a task and writes an initial state log", async () => {
    const repository = new InMemoryAgentTaskRepository();
    const stateMachine = new AgentTaskStateMachine(repository);

    const task = await stateMachine.createTask(
      {
        tenantId: "tenant-1",
        agentId: "agent-1",
        operatorId: "user-1",
        prompt: "run agent"
      },
      "req-1"
    );

    expect(task.status).toBe(AgentTaskStatus.CREATED);
    expect(repository.logs).toHaveLength(1);
    expect(repository.logs[0]).toMatchObject({
      fromStatus: null,
      toStatus: AgentTaskStatus.CREATED
    });
  });

  it("supports the approval flow and writes a log for every transition", async () => {
    const repository = new InMemoryAgentTaskRepository();
    const stateMachine = new AgentTaskStateMachine(repository);
    const task = await stateMachine.createTask(
      {
        tenantId: "tenant-1",
        agentId: "agent-1",
        operatorId: "user-1",
        prompt: "call risky tool"
      },
      "req-1"
    );

    await stateMachine.startTask(task.id, baseTransition(), "req-2");
    await stateMachine.enterToolCalling(task.id, baseTransition(), "req-3");
    await stateMachine.enterWaitingApproval(task.id, baseTransition(), "req-4");
    const approved = await stateMachine.approveTask(task.id, baseTransition(), "req-5");

    expect(approved.status).toBe(AgentTaskStatus.APPROVED);
    expect(repository.logs.map((log) => log.toStatus)).toEqual([
      AgentTaskStatus.CREATED,
      AgentTaskStatus.RUNNING,
      AgentTaskStatus.TOOL_CALLING,
      AgentTaskStatus.WAITING_APPROVAL,
      AgentTaskStatus.APPROVED
    ]);
  });

  it("rejects illegal transitions with a business error", async () => {
    const repository = new InMemoryAgentTaskRepository();
    const stateMachine = new AgentTaskStateMachine(repository);
    const task = await stateMachine.createTask(
      {
        tenantId: "tenant-1",
        agentId: "agent-1",
        operatorId: "user-1",
        prompt: "run agent"
      },
      "req-1"
    );

    await expect(stateMachine.completeTask(task.id, baseTransition(), "req-2")).rejects.toMatchObject({
      code: "AGENT_TASK_INVALID_TRANSITION"
    });
  });

  it("does not allow terminal tasks to transition again", async () => {
    const repository = new InMemoryAgentTaskRepository();
    const stateMachine = new AgentTaskStateMachine(repository);
    const task = await stateMachine.createTask(
      {
        tenantId: "tenant-1",
        agentId: "agent-1",
        operatorId: "user-1",
        prompt: "run agent"
      },
      "req-1"
    );

    await stateMachine.startTask(task.id, baseTransition(), "req-2");
    await stateMachine.completeTask(task.id, { ...baseTransition(), resultSummary: "done" }, "req-3");

    await expect(stateMachine.cancelTask(task.id, baseTransition(), "req-4")).rejects.toMatchObject({
      code: "AGENT_TASK_INVALID_TRANSITION"
    });
  });
});

function baseTransition() {
  return {
    tenantId: "tenant-1",
    operatorId: "user-1"
  };
}

