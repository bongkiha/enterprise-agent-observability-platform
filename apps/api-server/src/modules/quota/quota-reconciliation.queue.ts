import { Worker, type WorkerOptions } from "bullmq";
import { loadConfig } from "../../config/env";
import { logger } from "../../logger/pino.logger";
import { getQueue } from "../../providers/bullmq.provider";
import { quotaService } from "./quota.service";

export interface QuotaReconcileJob {
  tenantId?: string;
  mode?: "CHECK_ONLY" | "SYNC_REDIS_TO_POSTGRES" | "SYNC_POSTGRES_TO_REDIS";
}

let worker: Worker<QuotaReconcileJob> | null = null;

// Quota reconciliation periodically compares Redis hot counters with PostgreSQL final state.
export async function scheduleQuotaReconciliation(): Promise<void> {
  const queue = getQueue<QuotaReconcileJob>("quota-reconciliation");
  await queue.add(
    "quota.reconcile",
    { mode: "CHECK_ONLY" },
    {
      jobId: "quota.reconcile.periodic",
      repeat: { every: 5 * 60 * 1000 }
    }
  );
}

export function startQuotaReconciliationWorker(): Worker<QuotaReconcileJob> {
  if (worker) {
    return worker;
  }

  worker = new Worker<QuotaReconcileJob>(
    "quota-reconciliation",
    async (job) => {
      await quotaService.reconcileQuota(
        { tenantId: job.data.tenantId, mode: job.data.mode ?? "CHECK_ONLY" },
        `quota.reconcile:${job.id ?? Date.now()}`,
        "quota-reconcile-worker"
      );
    },
    workerOptions()
  );

  worker.on("failed", (job, error) => {
    logger.error({ err: error, jobId: job?.id, module: "quota" }, "quota reconciliation job failed");
  });

  return worker;
}

export async function closeQuotaReconciliationWorker(): Promise<void> {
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
