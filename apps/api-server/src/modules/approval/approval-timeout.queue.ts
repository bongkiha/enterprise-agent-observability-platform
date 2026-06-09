import { Worker, type WorkerOptions } from "bullmq";
import { loadConfig } from "../../config/env";
import { logger } from "../../logger/pino.logger";
import { getQueue } from "../../providers/bullmq.provider";
import { approvalService } from "./approval.service";

export interface ApprovalTimeoutJob {
  tenantId: string;
  taskId: string;
}

let worker: Worker<ApprovalTimeoutJob> | null = null;

export async function scheduleApprovalTimeout(data: ApprovalTimeoutJob, delayMs: number): Promise<void> {
  await getQueue<ApprovalTimeoutJob>("approval-timeout").add("approval.timeout", data, {
    jobId: `approval-timeout:${data.taskId}`,
    delay: Math.max(0, delayMs)
  });
}

export function startApprovalTimeoutWorker(): Worker<ApprovalTimeoutJob> {
  if (worker) return worker;
  worker = new Worker<ApprovalTimeoutJob>("approval-timeout", async (job) => {
    await approvalService.expireApproval(job.data.tenantId, job.data.taskId, `approval-timeout:${job.id}`);
  }, workerOptions());
  worker.on("failed", (job, error) => logger.error({ err: error, jobId: job?.id, module: "approval" }, "approval timeout failed"));
  return worker;
}

export async function closeApprovalTimeoutWorker(): Promise<void> {
  if (worker) {
    await worker.close();
    worker = null;
  }
}

function workerOptions(): WorkerOptions {
  const config = loadConfig();
  return {
    connection: {
      host: config.redis.host,
      port: config.redis.port,
      password: config.redis.password,
      db: config.redis.db,
      maxRetriesPerRequest: null
    },
    prefix: config.bullmq.prefix
  };
}
