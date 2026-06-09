import { AppDataSource } from "../../config/data-source";
import { getRegisteredQueueNames } from "../../providers/bullmq.provider";
import { getRabbitMqChannel } from "../../providers/rabbitmq.provider";
import { getRedisClient } from "../../providers/redis.provider";

export interface HealthSnapshot {
  service: string;
  status: "UP" | "DEGRADED";
  dependencies: {
    postgres: "UP" | "DOWN";
    redis: "UP" | "DOWN";
    rabbitmq: "UP" | "DOWN";
    bullmqQueues: string[];
  };
  checkedAt: string;
}

// Health checks give load balancers and monitoring systems a lightweight service signal.
export function getHealthSnapshot(): HealthSnapshot {
  const redis = getRedisClient();
  const dependencies = {
    postgres: AppDataSource.isInitialized ? ("UP" as const) : ("DOWN" as const),
    redis: redis.status === "ready" ? ("UP" as const) : ("DOWN" as const),
    rabbitmq: getRabbitMqChannel() ? ("UP" as const) : ("DOWN" as const),
    bullmqQueues: getRegisteredQueueNames()
  };
  const status = Object.values({
    postgres: dependencies.postgres,
    redis: dependencies.redis,
    rabbitmq: dependencies.rabbitmq
  }).every((value) => value === "UP")
    ? "UP"
    : "DEGRADED";

  return {
    service: "api-server",
    status,
    dependencies,
    checkedAt: new Date().toISOString()
  };
}
