import type { RedisQuotaDeductInput, RedisQuotaDeductResult } from "../quota-redis.port";
import { quotaDeductLua } from "../scripts/quota-deduct.lua";

class LuaAtomicQuotaSimulator {
  private readonly values = new Map<string, number | string>();
  private lock: Promise<void> = Promise.resolve();

  setNumber(key: string, value: number): void {
    this.values.set(key, value);
  }

  async eval(input: RedisQuotaDeductInput): Promise<RedisQuotaDeductResult> {
    const previous = this.lock;
    let release!: () => void;
    this.lock = new Promise<void>((resolve) => {
      release = resolve;
    });
    await previous;

    try {
      return this.runLuaSemantics(input);
    } finally {
      release();
    }
  }

  private runLuaSemantics(input: RedisQuotaDeductInput): RedisQuotaDeductResult {
    const [remainingKey, usedKey, dailyUsedKey, dailyLimitKey, requestRecordKey] = input.keys;
    if (this.values.has(requestRecordKey)) {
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
    this.values.set(requestRecordKey, input.requestId);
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

describe("quotaDeductLua concurrency semantics", () => {
  it("keeps idempotency and quota counters in one Redis Lua script", () => {
    expect(quotaDeductLua).toContain("redis.call('EXISTS', requestRecordKey)");
    expect(quotaDeductLua).toContain("redis.call('DECRBY', remainingKey, amount)");
    expect(quotaDeductLua).toContain("redis.call('INCRBY', usedKey, amount)");
    expect(quotaDeductLua).toContain("redis.call('SET', requestRecordKey");
  });

  it("allows only available quota under concurrent deduction pressure", async () => {
    const redis = new LuaAtomicQuotaSimulator();
    redis.setNumber("quota:tenant:tenant-1:remaining", 5);
    redis.setNumber("quota:tenant:tenant-1:used", 0);

    const results = await Promise.all(
      Array.from({ length: 20 }, (_, index) =>
        redis.eval({
          keys: [
            "quota:tenant:tenant-1:remaining",
            "quota:tenant:tenant-1:used",
            "quota:agent:tenant-1:agent-1:20260529:used",
            "quota:agent:agent-1:daily-limit",
            `quota:deduct:record:req-${index}`
          ],
          requestId: `req-${index}`,
          amount: 1,
          defaultDailyLimit: 100,
          recordTtlSeconds: 86400,
          dailyTtlSeconds: 129600
        })
      )
    );

    expect(results.filter((result) => result.code === "SUCCESS")).toHaveLength(5);
    expect(results.filter((result) => result.code === "INSUFFICIENT_QUOTA")).toHaveLength(15);
    expect(results.at(-1)).toMatchObject({ remaining: 0, used: 5, agentDailyUsed: 5 });
  });

  it("does not deduct twice for duplicate requestId", async () => {
    const redis = new LuaAtomicQuotaSimulator();
    const input: RedisQuotaDeductInput = {
      keys: [
        "quota:tenant:tenant-1:remaining",
        "quota:tenant:tenant-1:used",
        "quota:agent:tenant-1:agent-1:20260529:used",
        "quota:agent:agent-1:daily-limit",
        "quota:deduct:record:same-request"
      ],
      requestId: "same-request",
      amount: 3,
      defaultDailyLimit: 100,
      recordTtlSeconds: 86400,
      dailyTtlSeconds: 129600
    };
    redis.setNumber("quota:tenant:tenant-1:remaining", 10);

    const first = await redis.eval(input);
    const duplicate = await redis.eval(input);

    expect(first).toMatchObject({ code: "SUCCESS", remaining: 7, used: 3 });
    expect(duplicate).toMatchObject({ code: "DUPLICATE", remaining: 7, used: 3 });
  });
});
