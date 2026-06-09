import { AppDataSource } from "../../config/data-source";
import { AppError } from "../../middlewares/error.middleware";
import { QuotaReconciliationLog } from "./entities/quota-reconciliation-log.entity";
import { TenantQuotaLedger } from "./entities/tenant-quota-ledger.entity";
import { TenantQuota } from "./entities/tenant-quota.entity";
import type {
  HandleReconciliationLogDto,
  QueryReconciliationLogsDto
} from "./dto/quota.dto";

// QuotaRepository reads PostgreSQL final-state quota and persists ledger when MQ consumers are added.
export class QuotaRepository {
  async findTenantQuota(tenantId: string): Promise<TenantQuota | null> {
    return AppDataSource.getRepository(TenantQuota).findOne({ where: { tenantId } });
  }

  async createLedger(input: Partial<TenantQuotaLedger>): Promise<TenantQuotaLedger> {
    const repo = AppDataSource.getRepository(TenantQuotaLedger);
    return repo.save(repo.create(input));
  }

  async listTenantQuotas(tenantId?: string): Promise<TenantQuota[]> {
    return AppDataSource.getRepository(TenantQuota).find({
      where: tenantId ? { tenantId } : {},
      order: { tenantId: "ASC" }
    });
  }

  async rollbackTenantQuota(input: {
    tenantId: string;
    agentId: string;
    requestId: string;
    originalRequestId?: string;
    amount: number;
  }): Promise<TenantQuotaLedger> {
    return AppDataSource.transaction(async (manager) => {
      const ledgerRepo = manager.getRepository(TenantQuotaLedger);
      const existing = await ledgerRepo.findOne({ where: { requestId: input.requestId } });
      if (existing) {
        return existing;
      }

      const quotaRepo = manager.getRepository(TenantQuota);
      const quota = await quotaRepo.findOne({ where: { tenantId: input.tenantId } });
      if (!quota) {
        throw new AppError("QUOTA_NOT_FOUND", "Tenant quota not found", 404);
      }

      quota.remainingQuota += input.amount;
      quota.usedQuota = Math.max(0, quota.usedQuota - input.amount);
      await quotaRepo.save(quota);

      return ledgerRepo.save(
        ledgerRepo.create({
          tenantId: input.tenantId,
          agentId: input.agentId,
          requestId: input.requestId,
          amount: input.amount,
          remainingAfter: quota.remainingQuota,
          usedAfter: quota.usedQuota,
          type: "ROLLBACK",
          status: "PERSISTED"
        })
      );
    });
  }

  async syncPostgresTenantQuota(input: {
    tenantId: string;
    remainingQuota: number;
    usedQuota: number;
  }): Promise<TenantQuota> {
    const repo = AppDataSource.getRepository(TenantQuota);
    const quota = await repo.findOne({ where: { tenantId: input.tenantId } });
    if (!quota) {
      throw new AppError("QUOTA_NOT_FOUND", "Tenant quota not found", 404);
    }

    quota.remainingQuota = input.remainingQuota;
    quota.usedQuota = input.usedQuota;
    return repo.save(quota);
  }

  async createReconciliationLog(input: Partial<QuotaReconciliationLog>): Promise<QuotaReconciliationLog> {
    const repo = AppDataSource.getRepository(QuotaReconciliationLog);
    return repo.save(repo.create(input));
  }

  async queryReconciliationLogs(input: QueryReconciliationLogsDto): Promise<{
    items: QuotaReconciliationLog[];
    total: number;
  }> {
    const page = input.page ?? 1;
    const pageSize = input.pageSize ?? 20;
    const qb = AppDataSource.getRepository(QuotaReconciliationLog)
      .createQueryBuilder("log")
      .orderBy("log.createdAt", "DESC")
      .skip((page - 1) * pageSize)
      .take(pageSize);

    if (input.tenantId) {
      qb.andWhere("log.tenantId = :tenantId", { tenantId: input.tenantId });
    }
    if (input.status) {
      qb.andWhere("log.status = :status", { status: input.status });
    }
    if (input.type) {
      qb.andWhere("log.type = :type", { type: input.type });
    }

    const [items, total] = await qb.getManyAndCount();
    return { items, total };
  }

  async handleReconciliationLog(input: {
    id: string;
    operatorId: string;
    dto: HandleReconciliationLogDto;
  }): Promise<QuotaReconciliationLog> {
    const repo = AppDataSource.getRepository(QuotaReconciliationLog);
    const log = await repo.findOne({ where: { id: input.id } });
    if (!log) {
      throw new AppError("RECONCILIATION_LOG_NOT_FOUND", "Reconciliation log not found", 404);
    }

    log.status = input.dto.status;
    log.handledBy = input.operatorId;
    log.handledAt = new Date();
    log.handleNote = input.dto.note ?? null;
    return repo.save(log);
  }
}
