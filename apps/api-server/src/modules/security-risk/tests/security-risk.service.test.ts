import { AppError } from "../../../middlewares/error.middleware";
import { SecurityRiskService } from "../security-risk.service";

class FakeRedis {
  values = new Map<string, number>();

  async incr(key: string): Promise<number> {
    const next = (this.values.get(key) ?? 0) + 1;
    this.values.set(key, next);
    return next;
  }

  async expire(): Promise<number> {
    return 1;
  }
}

class FakeRepository {
  blacklist: unknown = null;
  graylist: unknown = null;
  hits: unknown[] = [];
  ipRecords: unknown[] = [];
  devices: unknown[] = [];

  async upsertIpRiskRecord(input: unknown) {
    this.ipRecords.push(input);
    return input;
  }

  async upsertDeviceFingerprint(input: unknown) {
    this.devices.push(input);
    return input;
  }

  async findActiveBlacklist() {
    return this.blacklist;
  }

  async findActiveGraylist() {
    return this.graylist;
  }

  async createRiskHitLog(input: unknown) {
    this.hits.push(input);
    return input;
  }
}

describe("SecurityRiskService", () => {
  it("blocks blacklist hits before normal request handling", async () => {
    const repository = new FakeRepository();
    repository.blacklist = { reason: "blocked ip", targetType: "IP", targetValue: "203.0.113.8" };
    const service = new SecurityRiskService({ repository: repository as never, redis: new FakeRedis() });

    await expect(service.inspectRequest(request())).rejects.toBeInstanceOf(AppError);
    expect(repository.hits).toHaveLength(1);
    expect(repository.ipRecords[0]).toMatchObject({ blocked: true, riskLevel: "CRITICAL" });
  });

  it("requires approval for graylisted non-GET requests", async () => {
    const repository = new FakeRepository();
    repository.graylist = {
      reason: "suspicious device",
      targetType: "DEVICE",
      targetValue: "fp-1",
      requiresApproval: true,
      rateLimitFactor: 4
    };
    const service = new SecurityRiskService({ repository: repository as never, redis: new FakeRedis() });

    await expect(service.inspectRequest(request({ method: "POST" }))).rejects.toMatchObject({
      code: "SECURITY_APPROVAL_REQUIRED"
    });
    expect(repository.hits).toHaveLength(1);
  });
});

function request(overrides: Partial<{ method: string; path: string; headers: Record<string, string> }> = {}) {
  const headers = {
    "x-device-fingerprint": "fp-1",
    "user-agent": "jest",
    ...(overrides.headers ?? {})
  };

  return {
    method: overrides.method ?? "GET",
    path: overrides.path ?? "/api/agent-tasks",
    socket: { remoteAddress: "203.0.113.8" },
    header: (name: string) => headers[name.toLowerCase()],
    res: { locals: { requestId: "req-1" } },
    auth: { tenantId: "00000000-0000-0000-0000-000000000001", userId: "user-1" }
  } as never;
}
