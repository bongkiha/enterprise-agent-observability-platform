import { Worker, type WorkerOptions } from "bullmq";
import { loadConfig } from "../../config/env";
import { logger } from "../../logger/pino.logger";
import { getQueue } from "../../providers/bullmq.provider";
import { billingOrderService } from "./billing.service";

export interface BillingOrderTimeoutJob {
  tenantId: string;
  orderId: string;
  orderNo: string;
}

let worker: Worker<BillingOrderTimeoutJob> | null = null;

// Delayed timeout jobs close unpaid orders and roll back reserved package inventory.
export async function scheduleBillingOrderTimeout(
  data: BillingOrderTimeoutJob,
  delayMs: number
): Promise<void> {
  const queue = getQueue<BillingOrderTimeoutJob>("billing-order-timeout");
  await queue.add("cancel-unpaid-order", data, {
    jobId: `billing-timeout:${data.orderId}`,
    delay: Math.max(delayMs, 0)
  });
}

export function startBillingOrderTimeoutWorker(): Worker<BillingOrderTimeoutJob> {
  if (worker) {
    return worker;
  }

  worker = new Worker<BillingOrderTimeoutJob>(
    "billing-order-timeout",
    async (job) => {
      await billingOrderService.cancelTimedOutOrder({
        tenantId: job.data.tenantId,
        orderId: job.data.orderId,
        requestId: `timeout:${job.id ?? job.data.orderId}`,
        now: new Date()
      });
    },
    workerOptions()
  );

  worker.on("failed", (job, error) => {
    logger.error({ err: error, jobId: job?.id, module: "billing" }, "billing timeout job failed");
  });

  return worker;
}

export async function closeBillingOrderTimeoutWorker(): Promise<void> {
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
