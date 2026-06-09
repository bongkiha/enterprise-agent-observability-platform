import "reflect-metadata";
import { DataSource } from "typeorm";
import { AgentTask } from "../modules/agent-task/entities/agent-task.entity";
import { AgentTaskStateLog } from "../modules/agent-task/entities/agent-task-state-log.entity";
import { AgentToolCall } from "../modules/agent-trace/entities/agent-tool-call.entity";
import { AgentTraceSpan } from "../modules/agent-trace/entities/agent-trace-span.entity";
import { AgentTrace } from "../modules/agent-trace/entities/agent-trace.entity";
import { ApprovalRecord } from "../modules/approval/entities/approval-record.entity";
import { ApprovalTask } from "../modules/approval/entities/approval-task.entity";
import { SecurityTicketLog } from "../modules/approval/entities/security-ticket-log.entity";
import { SecurityTicket } from "../modules/approval/entities/security-ticket.entity";
import { SysRefreshToken } from "../modules/auth/entities/sys-refresh-token.entity";
import { SysUser } from "../modules/auth/entities/sys-user.entity";
import { BillingOrderStateLog } from "../modules/billing/entities/billing-order-state-log.entity";
import { BillingOrder } from "../modules/billing/entities/billing-order.entity";
import { PaymentCallbackLog } from "../modules/billing/entities/payment-callback-log.entity";
import { PaymentRecord } from "../modules/billing/entities/payment-record.entity";
import { QuotaActivity } from "../modules/billing/entities/quota-activity.entity";
import { ChatConversation } from "../modules/chat/entities/chat-conversation.entity";
import { ChatMember } from "../modules/chat/entities/chat-member.entity";
import { ChatMessage } from "../modules/chat/entities/chat-message.entity";
import { FileAsset } from "../modules/file-asset/entities/file-asset.entity";
import { UploadPart } from "../modules/file-asset/entities/upload-part.entity";
import { EdgeNodeBindRecord } from "../modules/edge-node/entities/edge-node-bind-record.entity";
import { EdgeNodeMetric } from "../modules/edge-node/entities/edge-node-metric.entity";
import { EdgeNode } from "../modules/edge-node/entities/edge-node.entity";
import { TenantQuotaLedger } from "../modules/quota/entities/tenant-quota-ledger.entity";
import { QuotaReconciliationLog } from "../modules/quota/entities/quota-reconciliation-log.entity";
import { TenantQuota } from "../modules/quota/entities/tenant-quota.entity";
import { DeadLetterMessage } from "../modules/mq/entities/dead-letter-message.entity";
import { SysMenu } from "../modules/rbac/entities/sys-menu.entity";
import { SysPermission } from "../modules/rbac/entities/sys-permission.entity";
import { SysRolePermission } from "../modules/rbac/entities/sys-role-permission.entity";
import { SysRole } from "../modules/rbac/entities/sys-role.entity";
import { SysUserRole } from "../modules/rbac/entities/sys-user-role.entity";
import { Blacklist } from "../modules/security-risk/entities/blacklist.entity";
import { DeviceFingerprint } from "../modules/security-risk/entities/device-fingerprint.entity";
import { Graylist } from "../modules/security-risk/entities/graylist.entity";
import { IpRiskRecord } from "../modules/security-risk/entities/ip-risk-record.entity";
import { RiskHitLog } from "../modules/security-risk/entities/risk-hit-log.entity";
import { RiskRule } from "../modules/security-risk/entities/risk-rule.entity";
import { loadConfig } from "./env";

const config = loadConfig();

// TypeORM is the PostgreSQL boundary; feature repositories should depend on repositories, not raw clients.
export const AppDataSource = new DataSource({
  type: "postgres",
  host: config.database.host,
  port: config.database.port,
  username: config.database.username,
  password: config.database.password,
  database: config.database.database,
  entities: [
    SysUser,
    SysRefreshToken,
    SysRole,
    SysPermission,
    SysMenu,
    SysUserRole,
    SysRolePermission,
    AgentTask,
    AgentTaskStateLog,
    AgentTrace,
    AgentTraceSpan,
    AgentToolCall,
    ApprovalTask,
    ApprovalRecord,
    SecurityTicket,
    SecurityTicketLog,
    QuotaActivity,
    BillingOrder,
    BillingOrderStateLog,
    PaymentRecord,
    PaymentCallbackLog,
    ChatConversation,
    ChatMember,
    ChatMessage,
    FileAsset,
    UploadPart,
    EdgeNode,
    EdgeNodeMetric,
    EdgeNodeBindRecord,
    TenantQuota,
    TenantQuotaLedger,
    QuotaReconciliationLog,
    IpRiskRecord,
    DeviceFingerprint,
    Blacklist,
    Graylist,
    RiskRule,
    RiskHitLog,
    DeadLetterMessage
  ],
  migrations: [],
  synchronize: config.database.synchronize,
  logging: config.nodeEnv === "development" ? ["error", "warn"] : ["error"]
});

// Startup initializes the datasource once so modules share one connection pool.
export async function initializeDataSource(): Promise<DataSource> {
  if (!AppDataSource.isInitialized) {
    await AppDataSource.initialize();
  }

  return AppDataSource;
}

// Graceful shutdown closes the pool before the process exits.
export async function closeDataSource(): Promise<void> {
  if (AppDataSource.isInitialized) {
    await AppDataSource.destroy();
  }
}
