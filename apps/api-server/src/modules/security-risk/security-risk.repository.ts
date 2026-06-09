import { Brackets, type ObjectLiteral, type Repository } from "typeorm";
import { AppDataSource } from "../../config/data-source";
import { Blacklist } from "./entities/blacklist.entity";
import { DeviceFingerprint } from "./entities/device-fingerprint.entity";
import { Graylist } from "./entities/graylist.entity";
import { IpRiskRecord } from "./entities/ip-risk-record.entity";
import { RiskHitLog } from "./entities/risk-hit-log.entity";
import { RiskRule } from "./entities/risk-rule.entity";
import type { QuerySecurityRiskDto, UpsertListEntryDto } from "./dto/security-risk.dto";

export class SecurityRiskRepository {
  async upsertIpRiskRecord(input: {
    tenantId?: string | null;
    ip: string;
    userAgent?: string | null;
    riskLevel?: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
    blocked?: boolean;
  }): Promise<IpRiskRecord> {
    const repo = AppDataSource.getRepository(IpRiskRecord);
    const qb = repo.createQueryBuilder("record").where("record.ip = :ip", { ip: input.ip });
    if (input.tenantId) {
      qb.andWhere("record.tenantId = :tenantId", { tenantId: input.tenantId });
    } else {
      qb.andWhere("record.tenantId IS NULL");
    }
    const existing = await qb.getOne();
    const record =
      existing ??
      repo.create({
        tenantId: input.tenantId ?? null,
        ip: input.ip,
        requestCount: 0,
        blockedCount: 0,
        riskLevel: input.riskLevel ?? "LOW",
        lastSeenAt: new Date()
      });

    record.userAgent = input.userAgent ?? record.userAgent ?? null;
    record.requestCount += 1;
    record.blockedCount += input.blocked ? 1 : 0;
    record.riskLevel = input.riskLevel ?? record.riskLevel;
    record.lastSeenAt = new Date();
    return repo.save(record);
  }

  async upsertDeviceFingerprint(input: {
    fingerprintId: string;
    tenantId?: string | null;
    userId?: string | null;
    platform?: string | null;
    deviceModel?: string | null;
    osVersion?: string | null;
    appVersion?: string | null;
    browserFingerprint?: string | null;
  }): Promise<DeviceFingerprint> {
    const repo = AppDataSource.getRepository(DeviceFingerprint);
    const existing = await repo.findOne({ where: { fingerprintId: input.fingerprintId } });
    const now = new Date();
    const device =
      existing ??
      repo.create({
        fingerprintId: input.fingerprintId,
        firstSeenAt: now,
        riskLevel: "LOW"
      });

    device.tenantId = input.tenantId ?? device.tenantId ?? null;
    device.userId = input.userId ?? device.userId ?? null;
    device.platform = input.platform ?? device.platform ?? null;
    device.deviceModel = input.deviceModel ?? device.deviceModel ?? null;
    device.osVersion = input.osVersion ?? device.osVersion ?? null;
    device.appVersion = input.appVersion ?? device.appVersion ?? null;
    device.browserFingerprint = input.browserFingerprint ?? device.browserFingerprint ?? null;
    device.lastSeenAt = now;
    return repo.save(device);
  }

  async findActiveBlacklist(input: {
    tenantId?: string | null;
    ip: string;
    deviceFingerprint?: string | null;
    userId?: string | null;
  }): Promise<Blacklist | null> {
    return this.findActiveListEntry(AppDataSource.getRepository(Blacklist), input);
  }

  async findActiveGraylist(input: {
    tenantId?: string | null;
    ip: string;
    deviceFingerprint?: string | null;
    userId?: string | null;
  }): Promise<Graylist | null> {
    return this.findActiveListEntry(AppDataSource.getRepository(Graylist), input);
  }

  async createRiskHitLog(input: Partial<RiskHitLog>): Promise<RiskHitLog> {
    const repo = AppDataSource.getRepository(RiskHitLog);
    return repo.save(repo.create(input));
  }

  async queryIpRiskRecords(input: QuerySecurityRiskDto) {
    return this.queryPaged(AppDataSource.getRepository(IpRiskRecord), input, ["ip", "userAgent"]);
  }

  async queryDeviceFingerprints(input: QuerySecurityRiskDto) {
    return this.queryPaged(AppDataSource.getRepository(DeviceFingerprint), input, [
      "fingerprintId",
      "userId",
      "platform",
      "deviceModel"
    ]);
  }

  async queryBlacklist(input: QuerySecurityRiskDto) {
    return this.queryPaged(AppDataSource.getRepository(Blacklist), input, ["targetValue", "reason"]);
  }

  async queryGraylist(input: QuerySecurityRiskDto) {
    return this.queryPaged(AppDataSource.getRepository(Graylist), input, ["targetValue", "reason"]);
  }

  async queryRiskHitLogs(input: QuerySecurityRiskDto) {
    return this.queryPaged(AppDataSource.getRepository(RiskHitLog), input, ["ip", "deviceFingerprint", "reason"]);
  }

  async createBlacklist(input: UpsertListEntryDto, operatorId: string): Promise<Blacklist> {
    const repo = AppDataSource.getRepository(Blacklist);
    return repo.save(repo.create(this.toListEntity(input, operatorId)));
  }

  async createGraylist(input: UpsertListEntryDto, operatorId: string): Promise<Graylist> {
    const repo = AppDataSource.getRepository(Graylist);
    return repo.save(
      repo.create({
        ...this.toListEntity(input, operatorId),
        rateLimitFactor: input.rateLimitFactor ?? 4,
        requiresApproval: input.requiresApproval ?? true
      })
    );
  }

  async updateBlacklist(id: string, input: Partial<UpsertListEntryDto>): Promise<Blacklist> {
    const repo = AppDataSource.getRepository(Blacklist);
    const entity = await repo.findOneByOrFail({ id });
    Object.assign(entity, this.toListPatch(input));
    return repo.save(entity);
  }

  async updateGraylist(id: string, input: Partial<UpsertListEntryDto>): Promise<Graylist> {
    const repo = AppDataSource.getRepository(Graylist);
    const entity = await repo.findOneByOrFail({ id });
    Object.assign(entity, this.toListPatch(input), {
      rateLimitFactor: input.rateLimitFactor ?? entity.rateLimitFactor,
      requiresApproval: input.requiresApproval ?? entity.requiresApproval
    });
    return repo.save(entity);
  }

  async disableBlacklist(id: string): Promise<void> {
    await AppDataSource.getRepository(Blacklist).update({ id }, { enabled: false });
  }

  async disableGraylist(id: string): Promise<void> {
    await AppDataSource.getRepository(Graylist).update({ id }, { enabled: false });
  }

  async queryRiskRules(input: QuerySecurityRiskDto) {
    return this.queryPaged(AppDataSource.getRepository(RiskRule), input, ["name", "scope", "action"]);
  }

  private async findActiveListEntry<T extends Blacklist | Graylist>(
    repo: Repository<T>,
    input: { tenantId?: string | null; ip: string; deviceFingerprint?: string | null; userId?: string | null }
  ): Promise<T | null> {
    const now = new Date();
    const targets = [
      { type: "IP", value: input.ip },
      input.deviceFingerprint ? { type: "DEVICE", value: input.deviceFingerprint } : null,
      input.userId ? { type: "USER", value: input.userId } : null,
      input.tenantId ? { type: "TENANT", value: input.tenantId } : null
    ].filter(Boolean) as Array<{ type: string; value: string }>;

    if (targets.length === 0) {
      return null;
    }

    const qb = repo
      .createQueryBuilder("entry")
      .where("entry.enabled = true")
      .andWhere("(entry.expiresAt IS NULL OR entry.expiresAt > :now)", { now })
      .andWhere("(entry.tenantId IS NULL OR entry.tenantId = :tenantId)", {
        tenantId: input.tenantId ?? null
      })
      .andWhere(
        new Brackets((nested) => {
          targets.forEach((target, index) => {
            const clause = `(entry.targetType = :type${index} AND entry.targetValue = :value${index})`;
            const params = { [`type${index}`]: target.type, [`value${index}`]: target.value };
            if (index === 0) {
              nested.where(clause, params);
            } else {
              nested.orWhere(clause, params);
            }
          });
        })
      )
      .orderBy("entry.createdAt", "DESC");

    return qb.getOne();
  }

  private async queryPaged<T extends ObjectLiteral>(
    repo: Repository<T>,
    input: QuerySecurityRiskDto,
    keywordColumns: string[]
  ): Promise<{ items: T[]; total: number }> {
    const page = input.page ?? 1;
    const pageSize = input.pageSize ?? 20;
    const qb = repo.createQueryBuilder("item").skip((page - 1) * pageSize).take(pageSize);

    if (input.tenantId) {
      qb.andWhere("item.tenantId = :tenantId", { tenantId: input.tenantId });
    }
    if (input.targetType) {
      qb.andWhere("item.targetType = :targetType", { targetType: input.targetType });
    }
    if (input.riskLevel) {
      qb.andWhere("item.riskLevel = :riskLevel", { riskLevel: input.riskLevel });
    }
    if (input.status === "enabled") {
      qb.andWhere("item.enabled = true");
    }
    if (input.status === "disabled") {
      qb.andWhere("item.enabled = false");
    }
    if (input.keyword) {
      qb.andWhere(
        new Brackets((nested) => {
          keywordColumns.forEach((column, index) => {
            const clause = `item.${column} ILIKE :keyword`;
            if (index === 0) {
              nested.where(clause, { keyword: `%${input.keyword}%` });
            } else {
              nested.orWhere(clause, { keyword: `%${input.keyword}%` });
            }
          });
        })
      );
    }

    qb.orderBy("item.createdAt", "DESC");
    const [items, total] = await qb.getManyAndCount();
    return { items, total };
  }

  private toListEntity(input: UpsertListEntryDto, operatorId: string) {
    return {
      tenantId: input.tenantId ?? null,
      targetType: input.targetType,
      targetValue: input.targetValue,
      reason: input.reason,
      enabled: input.enabled ?? true,
      expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
      createdBy: operatorId
    };
  }

  private toListPatch(input: Partial<UpsertListEntryDto>) {
    return {
      tenantId: input.tenantId,
      targetType: input.targetType,
      targetValue: input.targetValue,
      reason: input.reason,
      enabled: input.enabled,
      expiresAt: input.expiresAt ? new Date(input.expiresAt) : undefined
    };
  }
}
