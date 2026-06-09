import { getRedisClient } from "../../providers/redis.provider";
import { quotaRollbackRecordKey, tenantRemainingKey, tenantUsedKey } from "./quota-keys";
import { quotaDeductLua } from "./scripts/quota-deduct.lua";

export interface RedisQuotaDeductInput {
  keys: string[];
  requestId: string;
  amount: number;
  defaultDailyLimit: number;
  recordTtlSeconds: number;
  dailyTtlSeconds: number;
}

export interface RedisQuotaDeductResult {
  code: "SUCCESS" | "DUPLICATE" | "INSUFFICIENT_QUOTA" | "AGENT_DAILY_LIMIT_EXCEEDED";
  remaining: number;
  used: number;
  agentDailyUsed: number;
}

export interface QuotaRedisPort {
  deduct(input: RedisQuotaDeductInput): Promise<RedisQuotaDeductResult>;
  getTenantCounters(tenantId: string): Promise<{ remaining: number; used: number }>;
  rollbackTenantQuota(input: {
    tenantId: string;
    amount: number;
    requestId: string;
    recordTtlSeconds: number;
  }): Promise<{ duplicate: boolean; remaining: number; used: number }>;
  overwriteTenantCounters(input: { tenantId: string; remaining: number; used: number }): Promise<void>;
}

// Production Redis adapter executes the Lua script as one atomic command.
export class RedisQuotaAdapter implements QuotaRedisPort {
  async deduct(input: RedisQuotaDeductInput): Promise<RedisQuotaDeductResult> {
    const raw = (await getRedisClient().eval(
      quotaDeductLua,
      input.keys.length,
      ...input.keys,
      input.requestId,
      String(input.amount),
      String(input.defaultDailyLimit),
      String(input.recordTtlSeconds),
      String(input.dailyTtlSeconds)
    )) as [RedisQuotaDeductResult["code"], number | string, number | string, number | string];

    return {
      code: raw[0],
      remaining: Number(raw[1]),
      used: Number(raw[2]),
      agentDailyUsed: Number(raw[3])
    };
  }

  async getTenantCounters(tenantId: string): Promise<{ remaining: number; used: number }> {
    const redis = getRedisClient();
    const [remaining, used] = await redis.mget(
      tenantRemainingKey(tenantId),
      tenantUsedKey(tenantId)
    );

    return {
      remaining: Number(remaining ?? 0),
      used: Number(used ?? 0)
    };
  }

  async rollbackTenantQuota(input: {
    tenantId: string;
    amount: number;
    requestId: string;
    recordTtlSeconds: number;
  }): Promise<{ duplicate: boolean; remaining: number; used: number }> {
    const redis = getRedisClient();
    const recordKey = quotaRollbackRecordKey(input.requestId);
    const remainingKey = tenantRemainingKey(input.tenantId);
    const usedKey = tenantUsedKey(input.tenantId);
    const marked = await redis.set(recordKey, input.requestId, "EX", input.recordTtlSeconds, "NX");
    if (!marked) {
      const counters = await this.getTenantCounters(input.tenantId);
      return { duplicate: true, ...counters };
    }

    const results = await redis
      .multi()
      .incrby(remainingKey, input.amount)
      .decrby(usedKey, input.amount)
      .exec();

    return {
      duplicate: false,
      remaining: Number(results?.[0]?.[1] ?? 0),
      used: Number(results?.[1]?.[1] ?? 0)
    };
  }

  async overwriteTenantCounters(input: { tenantId: string; remaining: number; used: number }): Promise<void> {
    await getRedisClient()
      .multi()
      .set(tenantRemainingKey(input.tenantId), input.remaining)
      .set(tenantUsedKey(input.tenantId), input.used)
      .exec();
  }
}
