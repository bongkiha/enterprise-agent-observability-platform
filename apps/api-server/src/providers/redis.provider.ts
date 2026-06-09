import Redis from "ioredis";
import { loadConfig } from "../config/env";
import { logger } from "../logger/pino.logger";

let redisClient: Redis | null = null;

// Redis stores hot data such as auth blacklists, RBAC cache, rate limits, and quota counters.
export function getRedisClient(): Redis {
  if (!redisClient) {
    const config = loadConfig();
    redisClient = new Redis({
      host: config.redis.host,
      port: config.redis.port,
      password: config.redis.password,
      db: config.redis.db,
      maxRetriesPerRequest: null
    });

    redisClient.on("error", (error) => {
      logger.error({ err: error, module: "redis" }, "redis connection error");
    });
  }

  return redisClient;
}

// Startup pings Redis so deployment health fails early when hot data storage is unreachable.
export async function initializeRedis(): Promise<Redis> {
  const client = getRedisClient();
  await client.ping();
  return client;
}

// Shutdown closes the Redis socket without dropping pending commands abruptly.
export async function closeRedis(): Promise<void> {
  if (redisClient) {
    await redisClient.quit();
    redisClient = null;
  }
}

