import { Worker, type WorkerOptions } from "bullmq";
import { loadConfig } from "../../config/env";
import { logger } from "../../logger/pino.logger";
import { getQueue } from "../../providers/bullmq.provider";
import { edgeNodeService } from "./edge-node.service";

export interface EdgeNodeOfflineDetectionJob {
  cutoffSeconds?: number;
}

let worker: Worker<EdgeNodeOfflineDetectionJob> | null = null;

// The offline detector marks nodes offline when heartbeats stop beyond the tolerated interval.
export async function scheduleEdgeNodeOfflineDetection(): Promise<void> {
  const queue = getQueue<EdgeNodeOfflineDetectionJob>("edge-node-offline-detection");
  await queue.add(
    "edge-node.detect-offline",
    { cutoffSeconds: 15 },
    {
      jobId: "edge-node.detect-offline.periodic",
      repeat: { every: 10 * 1000 }
    }
  );
}

export function startEdgeNodeOfflineDetectionWorker(): Worker<EdgeNodeOfflineDetectionJob> {
  if (worker) {
    return worker;
  }

  worker = new Worker<EdgeNodeOfflineDetectionJob>(
    "edge-node-offline-detection",
    async (job) => {
      await edgeNodeService.detectOfflineNodes({
        cutoffSeconds: job.data.cutoffSeconds ?? 15,
        requestId: `edge.offline:${job.id ?? Date.now()}`
      });
    },
    workerOptions()
  );

  worker.on("failed", (job, error) => {
    logger.error({ err: error, jobId: job?.id, module: "edge-node" }, "edge node offline detection failed");
  });

  return worker;
}

export async function closeEdgeNodeOfflineDetectionWorker(): Promise<void> {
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
