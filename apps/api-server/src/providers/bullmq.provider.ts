import { Queue, type JobsOptions, type QueueOptions } from "bullmq";
import { loadConfig } from "../config/env";

const queues = new Map<string, Queue<any>>();

// BullMQ owns delayed and scheduled enterprise jobs such as quota reconciliation and timeout cancellation.
export function getQueue<TData = unknown>(name: string): Queue<TData, unknown, string> {
  const existing = queues.get(name);
  if (existing) {
    return existing as Queue<TData, unknown, string>;
  }

  const queue = new Queue<TData, unknown, string>(name, queueOptions());

  queues.set(name, queue);
  return queue;
}

function queueOptions(): QueueOptions {
  const config = loadConfig();

  return {
    connection: {
      host: config.redis.host,
      port: config.redis.port,
      password: config.redis.password,
      db: config.redis.db,
      maxRetriesPerRequest: null
    },
    prefix: config.bullmq.prefix,
    defaultJobOptions: defaultJobOptions()
  };
}

// Shared job defaults give retry and cleanup behavior to every business scheduler by default.
function defaultJobOptions(): JobsOptions {
  return {
    attempts: 3,
    backoff: {
      type: "exponential",
      delay: 1000
    },
    removeOnComplete: 1000,
    removeOnFail: 5000
  };
}

// Startup creates canonical queues so health checks can report scheduler readiness.
export function initializeBullMq(): void {
  getQueue("billing-order-timeout");
  getQueue("quota-reconciliation");
  getQueue("audit-report");
  getQueue("edge-node-offline-detection");
  getQueue("risk-event-delayed-review");
}

// Shutdown closes queue handles before Redis is disconnected.
export async function closeBullMq(): Promise<void> {
  await Promise.all([...queues.values()].map((queue) => queue.close()));
  queues.clear();
}

export function getRegisteredQueueNames(): string[] {
  return [...queues.keys()];
}
