import { AppError } from "../../middlewares/error.middleware";
import { recordQuotaDeduction } from "../../middlewares/metrics.middleware";
import { writeAuditLog } from "../audit/audit.service";
import type {
  DeductQuotaDto,
  DeductQuotaResult,
  HandleReconciliationLogDto,
  ManualReconcileDto,
  PaginatedReconciliationLogs,
  QueryReconciliationLogsDto,
  ReconciliationLogView,
  RollbackQuotaDto,
  TenantQuotaView
} from "./dto/quota.dto";
import { QuotaMqPublisher } from "./quota-mq.publisher";
import { QuotaRepository } from "./quota.repository";
import { RedisQuotaAdapter, type QuotaRedisPort } from "./quota-redis.port";
import {
  agentDailyLimitKey,
  agentDailyUsedKey,
  quotaDeductRecordKey,
  tenantRemainingKey,
  tenantUsedKey
} from "./quota-keys";

export interface QuotaServicePorts {
  redis?: QuotaRedisPort;
  repository?: QuotaRepository;
  mqPublisher?: QuotaMqPublisher;
}

// QuotaService coordinates Redis hot deduction, idempotency, MQ ledger event, and audit logging.
export class QuotaService {
  private readonly redis: QuotaRedisPort;
  private readonly repository: QuotaRepository;
  private readonly mqPublisher: QuotaMqPublisher;

  constructor(ports: QuotaServicePorts = {}) {
    this.redis = ports.redis ?? new RedisQuotaAdapter();
    this.repository = ports.repository ?? new QuotaRepository();
    this.mqPublisher = ports.mqPublisher ?? new QuotaMqPublisher();
  }

  async deductQuota(input: DeductQuotaDto, requestIdForAudit: string): Promise<DeductQuotaResult> {
    this.validateDeductInput(input);
    const today = new Date().toISOString().slice(0, 10).replaceAll("-", "");
    const result = await this.redis.deduct({
      keys: [
        tenantRemainingKey(input.tenantId),
        tenantUsedKey(input.tenantId),
        agentDailyUsedKey(input.tenantId, input.agentId, today),
        agentDailyLimitKey(input.agentId),
        quotaDeductRecordKey(input.requestId)
      ],
      requestId: input.requestId,
      amount: input.amount,
      defaultDailyLimit: input.dailyLimit ?? 10000,
      recordTtlSeconds: 24 * 60 * 60,
      dailyTtlSeconds: 36 * 60 * 60
    });
    const response: DeductQuotaResult = {
      ...result,
      tenantId: input.tenantId,
      agentId: input.agentId,
      requestId: input.requestId,
      amount: input.amount
    };
    recordQuotaDeduction(response.code, input.tenantId, input.amount);

    if (response.code === "SUCCESS") {
      await this.mqPublisher.publishLedgerPersist(response, input.taskId);
      writeAuditLog({
        tenantId: input.tenantId,
        operatorId: input.agentId,
        action: "QUOTA_DEDUCT",
        resourceType: "tenant_quota",
        resourceId: input.tenantId,
        requestId: requestIdForAudit,
        result: "SUCCESS"
      });
    }

    return response;
  }

  async queryTenantQuota(tenantId: string): Promise<TenantQuotaView> {
    if (!tenantId) {
      throw new AppError("VALIDATION_ERROR", "tenantId is required", 400);
    }

    const quota = await this.repository.findTenantQuota(tenantId);
    if (!quota) {
      throw new AppError("QUOTA_NOT_FOUND", "Tenant quota not found", 404);
    }

    return {
      tenantId: quota.tenantId,
      totalQuota: quota.totalQuota,
      remainingQuota: quota.remainingQuota,
      usedQuota: quota.usedQuota,
      agentDailyLimit: quota.agentDailyLimit
    };
  }

  async rollbackQuota(input: RollbackQuotaDto, operatorId: string): Promise<{
    tenantId: string;
    requestId: string;
    duplicate: boolean;
    remaining: number;
    used: number;
  }> {
    this.validateRollbackInput(input);
    const redisResult = await this.redis.rollbackTenantQuota({
      tenantId: input.tenantId,
      amount: input.amount,
      requestId: input.requestId,
      recordTtlSeconds: 24 * 60 * 60
    });
    const ledger = await this.repository.rollbackTenantQuota(input);
    await this.mqPublisher.publishRollback(input);
    await this.repository.createReconciliationLog({
      tenantId: input.tenantId,
      type: "ROLLBACK",
      status: "FIXED",
      redisRemaining: redisResult.remaining,
      redisUsed: redisResult.used,
      postgresRemaining: ledger.remainingAfter,
      postgresUsed: ledger.usedAfter,
      diffRemaining: redisResult.remaining - ledger.remainingAfter,
      diffUsed: redisResult.used - ledger.usedAfter,
      requestId: input.requestId,
      handledBy: operatorId,
      handledAt: new Date(),
      handleNote: input.reason,
      metadata: { originalRequestId: input.originalRequestId ?? null }
    });
    writeAuditLog({
      tenantId: input.tenantId,
      operatorId,
      action: "QUOTA_ROLLBACK",
      resourceType: "tenant_quota",
      resourceId: input.tenantId,
      requestId: input.requestId,
      result: "SUCCESS"
    });

    return {
      tenantId: input.tenantId,
      requestId: input.requestId,
      duplicate: redisResult.duplicate,
      remaining: redisResult.remaining,
      used: redisResult.used
    };
  }

  async reconcileQuota(input: ManualReconcileDto, requestId: string, operatorId = "quota-reconcile-worker"): Promise<{
    checked: number;
    mismatches: number;
    fixed: number;
  }> {
    const mode = input.mode ?? "CHECK_ONLY";
    const quotas = await this.repository.listTenantQuotas(input.tenantId);
    let mismatches = 0;
    let fixed = 0;

    for (const quota of quotas) {
      const redisCounters = await this.redis.getTenantCounters(quota.tenantId);
      const diffRemaining = redisCounters.remaining - quota.remainingQuota;
      const diffUsed = redisCounters.used - quota.usedQuota;
      const mismatch = diffRemaining !== 0 || diffUsed !== 0;
      if (!mismatch) {
        continue;
      }

      mismatches += 1;
      if (mode === "SYNC_REDIS_TO_POSTGRES") {
        await this.repository.syncPostgresTenantQuota({
          tenantId: quota.tenantId,
          remainingQuota: redisCounters.remaining,
          usedQuota: redisCounters.used
        });
        fixed += 1;
      }
      if (mode === "SYNC_POSTGRES_TO_REDIS") {
        await this.redis.overwriteTenantCounters({
          tenantId: quota.tenantId,
          remaining: quota.remainingQuota,
          used: quota.usedQuota
        });
        fixed += 1;
      }

      await this.repository.createReconciliationLog({
        tenantId: quota.tenantId,
        type: mode === "CHECK_ONLY" ? "MISMATCH" : "MANUAL_SYNC",
        status: mode === "CHECK_ONLY" ? "OPEN" : "FIXED",
        redisRemaining: redisCounters.remaining,
        redisUsed: redisCounters.used,
        postgresRemaining: quota.remainingQuota,
        postgresUsed: quota.usedQuota,
        diffRemaining,
        diffUsed,
        requestId,
        handledBy: mode === "CHECK_ONLY" ? null : operatorId,
        handledAt: mode === "CHECK_ONLY" ? null : new Date(),
        handleNote: mode
      });
    }

    writeAuditLog({
      tenantId: input.tenantId,
      operatorId,
      action: "QUOTA_RECONCILE",
      resourceType: "tenant_quota",
      resourceId: input.tenantId,
      requestId,
      result: "SUCCESS"
    });

    return { checked: quotas.length, mismatches, fixed };
  }

  async queryReconciliationLogs(input: QueryReconciliationLogsDto): Promise<PaginatedReconciliationLogs> {
    const page = Math.max(1, Number(input.page ?? 1));
    const pageSize = Math.min(100, Math.max(1, Number(input.pageSize ?? 20)));
    const result = await this.repository.queryReconciliationLogs({ ...input, page, pageSize });

    return {
      items: result.items.map((item) => this.toReconciliationLogView(item)),
      total: result.total,
      page,
      pageSize
    };
  }

  async handleReconciliationLog(
    id: string,
    input: HandleReconciliationLogDto,
    operatorId: string,
    requestId: string
  ): Promise<ReconciliationLogView> {
    if (!id) {
      throw new AppError("VALIDATION_ERROR", "id is required", 400);
    }
    if (!["FIXED", "IGNORED"].includes(input.status)) {
      throw new AppError("VALIDATION_ERROR", "status must be FIXED or IGNORED", 400);
    }

    const log = await this.repository.handleReconciliationLog({ id, operatorId, dto: input });
    writeAuditLog({
      tenantId: log.tenantId,
      operatorId,
      action: "QUOTA_RECONCILIATION_HANDLE",
      resourceType: "quota_reconciliation_log",
      resourceId: id,
      requestId,
      result: "SUCCESS"
    });
    return this.toReconciliationLogView(log);
  }

  private validateDeductInput(input: DeductQuotaDto): void {
    for (const field of ["tenantId", "agentId", "requestId"] as const) {
      if (!input[field]) {
        throw new AppError("VALIDATION_ERROR", `${field} is required`, 400);
      }
    }

    if (!Number.isInteger(input.amount) || input.amount <= 0) {
      throw new AppError("VALIDATION_ERROR", "amount must be a positive integer", 400);
    }
  }

  private validateRollbackInput(input: RollbackQuotaDto): void {
    for (const field of ["tenantId", "agentId", "requestId", "reason"] as const) {
      if (!input[field]) {
        throw new AppError("VALIDATION_ERROR", `${field} is required`, 400);
      }
    }
    if (!Number.isInteger(input.amount) || input.amount <= 0) {
      throw new AppError("VALIDATION_ERROR", "amount must be a positive integer", 400);
    }
  }

  private toReconciliationLogView(input: {
    id: string;
    tenantId: string;
    type: string;
    status: string;
    redisRemaining: number;
    redisUsed: number;
    postgresRemaining: number;
    postgresUsed: number;
    diffRemaining: number;
    diffUsed: number;
    requestId: string;
    handledBy: string | null;
    handledAt: Date | null;
    handleNote: string | null;
    createdAt: Date;
  }): ReconciliationLogView {
    return {
      id: input.id,
      tenantId: input.tenantId,
      type: input.type,
      status: input.status,
      redisRemaining: input.redisRemaining,
      redisUsed: input.redisUsed,
      postgresRemaining: input.postgresRemaining,
      postgresUsed: input.postgresUsed,
      diffRemaining: input.diffRemaining,
      diffUsed: input.diffUsed,
      requestId: input.requestId,
      handledBy: input.handledBy,
      handledAt: input.handledAt?.toISOString() ?? null,
      handleNote: input.handleNote,
      createdAt: input.createdAt.toISOString()
    };
  }
}

export const quotaService = new QuotaService();
