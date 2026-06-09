import type {
  QuotaRedisPort,
  RedisQuotaDeductInput,
  RedisQuotaDeductResult
} from "../quota-redis.port";
import { QuotaService } from "../quota.service";
import { TenantQuota } from "../entities/tenant-quota.entity";
import { QuotaReconciliationLog } from "../entities/quota-reconciliation-log.entity";

class InMemoryQuotaRedis implements QuotaRedisPort {
  private values = new Map<string, number | string>();
  private lock: Promise<void> = Promise.resolve();

  setNumber(key: string, value: number): void {
    this.values.set(key, value);
  }

  async deduct(input: RedisQuotaDeductInput): Promise<RedisQuotaDeductResult> {
    const previous = this.lock;
    let release!: () => void;
    this.lock = new Promise<void>((resolve) => {
      release = resolve;
    });
    await previous;

    try {
      return this.deductAtomic(input);
    } finally {
      release();
    }
  }

  async getTenantCounters(tenantId: string): Promise<{ remaining: number; used: number }> {
    return {
      remaining: this.numberValue(`quota:tenant:${tenantId}:remaining`),
      used: this.numberValue(`quota:tenant:${tenantId}:used`)
    };
  }

  async rollbackTenantQuota(input: {
    tenantId: string;
    amount: number;
    requestId: string;
  }): Promise<{ duplicate: boolean; remaining: number; used: number }> {
    const recordKey = `quota:rollback:record:${input.requestId}`;
    if (this.values.has(recordKey)) {
      const counters = await this.getTenantCounters(input.tenantId);
      return { duplicate: true, ...counters };
    }

    this.values.set(recordKey, input.requestId);
    const remainingKey = `quota:tenant:${input.tenantId}:remaining`;
    const usedKey = `quota:tenant:${input.tenantId}:used`;
    this.values.set(remainingKey, this.numberValue(remainingKey) + input.amount);
    this.values.set(usedKey, Math.max(0, this.numberValue(usedKey) - input.amount));
    const counters = await this.getTenantCounters(input.tenantId);
    return { duplicate: false, ...counters };
  }

  async overwriteTenantCounters(input: {
    tenantId: string;
    remaining: number;
    used: number;
  }): Promise<void> {
    this.values.set(`quota:tenant:${input.tenantId}:remaining`, input.remaining);
    this.values.set(`quota:tenant:${input.tenantId}:used`, input.used);
  }

  private deductAtomic(input: RedisQuotaDeductInput): RedisQuotaDeductResult {
    const [remainingKey, usedKey, dailyUsedKey, dailyLimitKey, requestKey] = input.keys;
    if (this.values.has(requestKey)) {
      return this.result("DUPLICATE", remainingKey, usedKey, dailyUsedKey);
    }

    const remaining = this.numberValue(remainingKey);
    const used = this.numberValue(usedKey);
    const dailyUsed = this.numberValue(dailyUsedKey);
    const dailyLimit = this.values.has(dailyLimitKey)
      ? this.numberValue(dailyLimitKey)
      : input.defaultDailyLimit;

    if (remaining < input.amount) {
      return { code: "INSUFFICIENT_QUOTA", remaining, used, agentDailyUsed: dailyUsed };
    }

    if (dailyUsed + input.amount > dailyLimit) {
      return { code: "AGENT_DAILY_LIMIT_EXCEEDED", remaining, used, agentDailyUsed: dailyUsed };
    }

    this.values.set(remainingKey, remaining - input.amount);
    this.values.set(usedKey, used + input.amount);
    this.values.set(dailyUsedKey, dailyUsed + input.amount);
    this.values.set(requestKey, input.requestId);
    return this.result("SUCCESS", remainingKey, usedKey, dailyUsedKey);
  }

  private result(
    code: RedisQuotaDeductResult["code"],
    remainingKey: string,
    usedKey: string,
    dailyUsedKey: string
  ): RedisQuotaDeductResult {
    return {
      code,
      remaining: this.numberValue(remainingKey),
      used: this.numberValue(usedKey),
      agentDailyUsed: this.numberValue(dailyUsedKey)
    };
  }

  private numberValue(key: string): number {
    return Number(this.values.get(key) ?? 0);
  }
}

class InMemoryQuotaRepository {
  readonly quotas = new Map<string, TenantQuota>();
  readonly logs: QuotaReconciliationLog[] = [];
  readonly ledgers = new Set<string>();

  async findTenantQuota(tenantId: string): Promise<TenantQuota | null> {
    return this.quotas.get(tenantId) ?? null;
  }

  async createLedger(): Promise<never> {
    throw new Error("not used");
  }

  async listTenantQuotas(tenantId?: string): Promise<TenantQuota[]> {
    const quotas = [...this.quotas.values()];
    return tenantId ? quotas.filter((quota) => quota.tenantId === tenantId) : quotas;
  }

  async rollbackTenantQuota(input: {
    tenantId: string;
    agentId: string;
    requestId: string;
    amount: number;
  }) {
    const quota = this.quotas.get(input.tenantId);
    if (!quota) {
      throw new Error("quota not found");
    }
    if (!this.ledgers.has(input.requestId)) {
      quota.remainingQuota += input.amount;
      quota.usedQuota = Math.max(0, quota.usedQuota - input.amount);
      this.ledgers.add(input.requestId);
    }

    return {
      tenantId: input.tenantId,
      agentId: input.agentId,
      requestId: input.requestId,
      amount: input.amount,
      remainingAfter: quota.remainingQuota,
      usedAfter: quota.usedQuota
    };
  }

  async syncPostgresTenantQuota(input: {
    tenantId: string;
    remainingQuota: number;
    usedQuota: number;
  }): Promise<TenantQuota> {
    const quota = this.quotas.get(input.tenantId);
    if (!quota) {
      throw new Error("quota not found");
    }
    quota.remainingQuota = input.remainingQuota;
    quota.usedQuota = input.usedQuota;
    return quota;
  }

  async createReconciliationLog(input: Partial<QuotaReconciliationLog>): Promise<QuotaReconciliationLog> {
    const log = {
      id: `log-${this.logs.length + 1}`,
      tenantId: input.tenantId ?? "tenant-1",
      type: input.type ?? "MISMATCH",
      status: input.status ?? "OPEN",
      redisRemaining: input.redisRemaining ?? 0,
      redisUsed: input.redisUsed ?? 0,
      postgresRemaining: input.postgresRemaining ?? 0,
      postgresUsed: input.postgresUsed ?? 0,
      diffRemaining: input.diffRemaining ?? 0,
      diffUsed: input.diffUsed ?? 0,
      requestId: input.requestId ?? "req-1",
      handledBy: input.handledBy ?? null,
      handledAt: input.handledAt ?? null,
      handleNote: input.handleNote ?? null,
      metadata: input.metadata ?? null,
      createdAt: new Date(),
      updatedAt: new Date()
    } as QuotaReconciliationLog;
    this.logs.push(log);
    return log;
  }

  async queryReconciliationLogs() {
    return { items: this.logs, total: this.logs.length };
  }

  async handleReconciliationLog() {
    throw new Error("not used");
  }

  setQuota(input: Partial<TenantQuota>): void {
    const quota = {
      id: input.id ?? "quota-1",
      tenantId: input.tenantId ?? "tenant-1",
      totalQuota: input.totalQuota ?? 100,
      remainingQuota: input.remainingQuota ?? 0,
      usedQuota: input.usedQuota ?? 0,
      agentDailyLimit: input.agentDailyLimit ?? 100,
      createdAt: new Date(),
      updatedAt: new Date()
    } as TenantQuota;
    this.quotas.set(quota.tenantId, quota);
  }
}

describe("QuotaService", () => {
  it("deducts quota concurrently without overselling tenant remaining quota", async () => {
    const redis = new InMemoryQuotaRedis();
    redis.setNumber("quota:tenant:tenant-1:remaining", 10);
    redis.setNumber("quota:tenant:tenant-1:used", 0);
    const service = createService(redis);

    const results = await Promise.all(
      Array.from({ length: 20 }, (_, index) =>
        service.deductQuota(
          {
            tenantId: "tenant-1",
            agentId: "agent-1",
            requestId: `req-${index}`,
            amount: 1,
            dailyLimit: 100
          },
          `http-req-${index}`
        )
      )
    );

    expect(results.filter((item) => item.code === "SUCCESS")).toHaveLength(10);
    expect(results.filter((item) => item.code === "INSUFFICIENT_QUOTA")).toHaveLength(10);
    expect(results.at(-1)?.remaining).toBe(0);
  });

  it("returns duplicate for the same requestId and does not deduct twice", async () => {
    const redis = new InMemoryQuotaRedis();
    redis.setNumber("quota:tenant:tenant-1:remaining", 10);
    const service = createService(redis);
    const payload = {
      tenantId: "tenant-1",
      agentId: "agent-1",
      requestId: "same-request",
      amount: 3,
      dailyLimit: 100
    };

    const first = await service.deductQuota(payload, "http-1");
    const second = await service.deductQuota(payload, "http-2");

    expect(first.code).toBe("SUCCESS");
    expect(second.code).toBe("DUPLICATE");
    expect(second.remaining).toBe(7);
    expect(second.used).toBe(3);
  });

  it("blocks deduction when agent daily limit would be exceeded", async () => {
    const redis = new InMemoryQuotaRedis();
    redis.setNumber("quota:tenant:tenant-1:remaining", 100);
    const service = createService(redis);

    const first = await service.deductQuota(
      { tenantId: "tenant-1", agentId: "agent-1", requestId: "req-1", amount: 6, dailyLimit: 10 },
      "http-1"
    );
    const second = await service.deductQuota(
      { tenantId: "tenant-1", agentId: "agent-1", requestId: "req-2", amount: 5, dailyLimit: 10 },
      "http-2"
    );

    expect(first.code).toBe("SUCCESS");
    expect(second.code).toBe("AGENT_DAILY_LIMIT_EXCEEDED");
    expect(second.agentDailyUsed).toBe(6);
  });

  it("rolls back Redis and PostgreSQL quota idempotently", async () => {
    const redis = new InMemoryQuotaRedis();
    redis.setNumber("quota:tenant:tenant-1:remaining", 20);
    redis.setNumber("quota:tenant:tenant-1:used", 80);
    const repository = new InMemoryQuotaRepository();
    repository.setQuota({ tenantId: "tenant-1", remainingQuota: 20, usedQuota: 80 });
    const service = createService(redis, repository);

    const first = await service.rollbackQuota(
      {
        tenantId: "tenant-1",
        agentId: "agent-1",
        requestId: "rollback-1",
        amount: 10,
        reason: "provision_failed"
      },
      "admin-1"
    );
    const second = await service.rollbackQuota(
      {
        tenantId: "tenant-1",
        agentId: "agent-1",
        requestId: "rollback-1",
        amount: 10,
        reason: "retry"
      },
      "admin-1"
    );

    expect(first).toMatchObject({ duplicate: false, remaining: 30, used: 70 });
    expect(second).toMatchObject({ duplicate: true, remaining: 30, used: 70 });
    expect(repository.quotas.get("tenant-1")).toMatchObject({ remainingQuota: 30, usedQuota: 70 });
  });

  it("writes reconciliation logs and can sync Redis counters to PostgreSQL", async () => {
    const redis = new InMemoryQuotaRedis();
    redis.setNumber("quota:tenant:tenant-1:remaining", 42);
    redis.setNumber("quota:tenant:tenant-1:used", 58);
    const repository = new InMemoryQuotaRepository();
    repository.setQuota({ tenantId: "tenant-1", remainingQuota: 40, usedQuota: 60 });
    const service = createService(redis, repository);

    const checkOnly = await service.reconcileQuota({ tenantId: "tenant-1" }, "reconcile-1");
    const fixed = await service.reconcileQuota(
      { tenantId: "tenant-1", mode: "SYNC_REDIS_TO_POSTGRES" },
      "reconcile-2",
      "admin-1"
    );

    expect(checkOnly).toEqual({ checked: 1, mismatches: 1, fixed: 0 });
    expect(fixed).toEqual({ checked: 1, mismatches: 1, fixed: 1 });
    expect(repository.logs.map((log) => log.status)).toEqual(["OPEN", "FIXED"]);
    expect(repository.quotas.get("tenant-1")).toMatchObject({ remainingQuota: 42, usedQuota: 58 });
  });
});

function createService(
  redis: QuotaRedisPort,
  repository: InMemoryQuotaRepository | Record<string, unknown> = {
    findTenantQuota: jest.fn(),
    createLedger: jest.fn()
  }
): QuotaService {
  return new QuotaService({
    redis,
    repository: repository as never,
    mqPublisher: {
      publishLedgerPersist: jest.fn().mockResolvedValue(undefined),
      publishRollback: jest.fn().mockResolvedValue(undefined)
    } as never
  });
}
