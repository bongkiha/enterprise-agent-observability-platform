import { createApp } from "./app";
import { loadConfig } from "./config/env";
import { initializeDataSource, closeDataSource } from "./config/data-source";
import { logger } from "./logger/pino.logger";
import { closeBullMq, initializeBullMq } from "./providers/bullmq.provider";
import { closeRabbitMq, initializeRabbitMq } from "./providers/rabbitmq.provider";
import { closeRedis, initializeRedis } from "./providers/redis.provider";
import { closeWebSocket, initializeWebSocket } from "./providers/websocket.provider";
import {
  closeBillingOrderTimeoutWorker,
  startBillingOrderTimeoutWorker
} from "./modules/billing/billing-timeout.queue";
import {
  closeQuotaReconciliationWorker,
  scheduleQuotaReconciliation,
  startQuotaReconciliationWorker
} from "./modules/quota/quota-reconciliation.queue";
import {
  closeApprovalTimeoutWorker,
  startApprovalTimeoutWorker
} from "./modules/approval/approval-timeout.queue";
import {
  closeEdgeNodeOfflineDetectionWorker,
  scheduleEdgeNodeOfflineDetection,
  startEdgeNodeOfflineDetectionWorker
} from "./modules/edge-node/edge-node-offline.queue";
import { startChatMessageConsumer } from "./modules/chat/chat-message.consumer";

const config = loadConfig();
const app = createApp();

// Infrastructure startup is centralized so providers are initialized before business routes receive traffic.
async function bootstrap() {
  await initializeDataSource();
  await initializeRedis();
  await initializeRabbitMq();
  initializeBullMq();
  await startChatMessageConsumer();
  startBillingOrderTimeoutWorker();
  startQuotaReconciliationWorker();
  startApprovalTimeoutWorker();
  startEdgeNodeOfflineDetectionWorker();
  await scheduleQuotaReconciliation();
  await scheduleEdgeNodeOfflineDetection();

  const server = app.listen(config.port, () => {
    logger.info(
      { port: config.port, env: config.nodeEnv, module: "bootstrap" },
      "api-server listening"
    );
  });
  initializeWebSocket(server);

  const shutdown = async (signal: NodeJS.Signals) => {
    logger.info({ signal, module: "bootstrap" }, "api-server shutting down");
    server.close(async () => {
      await closeWebSocket();
      await closeBillingOrderTimeoutWorker();
      await closeQuotaReconciliationWorker();
      await closeApprovalTimeoutWorker();
      await closeEdgeNodeOfflineDetectionWorker();
      await closeBullMq();
      await closeRabbitMq();
      await closeRedis();
      await closeDataSource();
      process.exit(0);
    });
  };

  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
}

bootstrap().catch(async (error) => {
  logger.error({ err: error, module: "bootstrap" }, "api-server bootstrap failed");
  await closeWebSocket();
  await closeBillingOrderTimeoutWorker();
  await closeQuotaReconciliationWorker();
  await closeApprovalTimeoutWorker();
  await closeEdgeNodeOfflineDetectionWorker();
  await closeBullMq();
  await closeRabbitMq();
  await closeRedis();
  await closeDataSource();
  process.exit(1);
});
