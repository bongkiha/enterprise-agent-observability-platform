import type { Request } from "express";
import { loadConfig } from "../../config/env";
import { AppError } from "../../middlewares/error.middleware";
import { getRedisClient } from "../../providers/redis.provider";
import { writeAuditLog } from "../audit/audit.service";
import type { RequestWithAuth } from "../auth/guards/auth.middleware";
import type { QuerySecurityRiskDto, SecurityContext, UpsertListEntryDto } from "./dto/security-risk.dto";
import { SecurityRiskRepository } from "./security-risk.repository";
import { extractClientIp } from "./utils/ip-extractor";

export interface SecurityRiskServicePorts {
  repository?: SecurityRiskRepository;
  redis?: {
    incr(key: string): Promise<number>;
    expire(key: string, seconds: number): Promise<number>;
  };
}

// SecurityRiskService evaluates IP, device, blacklist, graylist, and Redis rate limit decisions.
export class SecurityRiskService {
  private readonly repository: SecurityRiskRepository;
  private readonly redis?: SecurityRiskServicePorts["redis"];

  constructor(ports: SecurityRiskServicePorts = {}) {
    this.repository = ports.repository ?? new SecurityRiskRepository();
    this.redis = ports.redis;
  }

  async inspectRequest(req: RequestWithAuth): Promise<SecurityContext> {
    const config = loadConfig();
    const requestId = String(req.res?.locals.requestId ?? "unknown");
    const ipResult = extractClientIp(req, config.security.trustedProxies);
    const deviceFingerprint = this.extractDeviceFingerprint(req);
    const tenantId = req.auth?.tenantId;
    const userId = req.auth?.userId;
    const userAgent = req.header("user-agent") ?? null;

    if (deviceFingerprint) {
      await this.repository.upsertDeviceFingerprint({
        fingerprintId: deviceFingerprint,
        tenantId,
        userId,
        platform: req.header("x-device-platform") ?? "web",
        deviceModel: req.header("x-device-model") ?? null,
        osVersion: req.header("x-device-os") ?? null,
        appVersion: req.header("x-app-version") ?? null,
        browserFingerprint: req.header("x-browser-fingerprint") ?? null
      });
    }

    const listInput = { tenantId, ip: ipResult.ip, deviceFingerprint, userId };
    const blacklist = await this.repository.findActiveBlacklist(listInput);
    if (blacklist) {
      await this.recordHit(req, {
        ip: ipResult.ip,
        deviceFingerprint,
        action: "BLACKLIST_BLOCK",
        riskLevel: "CRITICAL",
        reason: blacklist.reason,
        metadata: { targetType: blacklist.targetType, targetValue: blacklist.targetValue }
      });
      await this.repository.upsertIpRiskRecord({ tenantId, ip: ipResult.ip, userAgent, riskLevel: "CRITICAL", blocked: true });
      throw new AppError("SECURITY_BLACKLIST_BLOCKED", "Request blocked by security blacklist", 403);
    }

    const graylist = await this.repository.findActiveGraylist(listInput);
    const graylisted = Boolean(graylist);
    const limit = graylisted ? config.security.graylistRateLimit : config.security.defaultRateLimit;
    const allowed = await this.hitRateLimit({
      tenantId,
      userId,
      ip: ipResult.ip,
      deviceFingerprint,
      path: req.path,
      windowSeconds: config.security.rateLimitWindowSeconds,
      limit
    });

    if (!allowed) {
      await this.recordHit(req, {
        ip: ipResult.ip,
        deviceFingerprint,
        action: "RATE_LIMIT",
        riskLevel: graylisted ? "HIGH" : "MEDIUM",
        reason: graylisted ? "graylist_strict_rate_limit" : "default_rate_limit",
        metadata: { limit, windowSeconds: config.security.rateLimitWindowSeconds }
      });
      await this.repository.upsertIpRiskRecord({ tenantId, ip: ipResult.ip, userAgent, riskLevel: "HIGH", blocked: true });
      throw new AppError("SECURITY_RATE_LIMITED", "Request rate limit exceeded", 429);
    }

    if (graylist) {
      await this.recordHit(req, {
        ip: ipResult.ip,
        deviceFingerprint,
        action: "GRAYLIST_HIT",
        riskLevel: "HIGH",
        reason: graylist.reason,
        metadata: { targetType: graylist.targetType, targetValue: graylist.targetValue }
      });
      if (graylist.requiresApproval && req.method !== "GET" && !req.header("x-risk-approval-token")) {
        throw new AppError("SECURITY_APPROVAL_REQUIRED", "Graylist request requires risk approval", 428);
      }
    }

    await this.repository.upsertIpRiskRecord({
      tenantId,
      ip: ipResult.ip,
      userAgent,
      riskLevel: graylisted ? "HIGH" : "LOW"
    });
    req.security = {
      ip: ipResult.ip,
      trustedProxyUsed: ipResult.trustedProxyUsed,
      deviceFingerprint,
      graylisted,
      requiresApproval: Boolean(graylist?.requiresApproval),
      rateLimitFactor: graylist?.rateLimitFactor ?? 1
    };

    return req.security;
  }

  async queryIpRiskRecords(input: QuerySecurityRiskDto) {
    return this.page(await this.repository.queryIpRiskRecords(this.normalizePage(input)), input);
  }

  async queryDeviceFingerprints(input: QuerySecurityRiskDto) {
    return this.page(await this.repository.queryDeviceFingerprints(this.normalizePage(input)), input);
  }

  async queryBlacklist(input: QuerySecurityRiskDto) {
    return this.page(await this.repository.queryBlacklist(this.normalizePage(input)), input);
  }

  async queryGraylist(input: QuerySecurityRiskDto) {
    return this.page(await this.repository.queryGraylist(this.normalizePage(input)), input);
  }

  async queryRiskHitLogs(input: QuerySecurityRiskDto) {
    return this.page(await this.repository.queryRiskHitLogs(this.normalizePage(input)), input);
  }

  async createListEntry(type: "blacklist" | "graylist", input: UpsertListEntryDto, operatorId: string, requestId: string) {
    this.validateListInput(input);
    const entry =
      type === "blacklist"
        ? await this.repository.createBlacklist(input, operatorId)
        : await this.repository.createGraylist(input, operatorId);
    this.audit(type.toUpperCase() + "_CREATE", operatorId, entry.id, requestId);
    return entry;
  }

  async updateListEntry(type: "blacklist" | "graylist", id: string, input: Partial<UpsertListEntryDto>, operatorId: string, requestId: string) {
    const entry =
      type === "blacklist"
        ? await this.repository.updateBlacklist(id, input)
        : await this.repository.updateGraylist(id, input);
    this.audit(type.toUpperCase() + "_UPDATE", operatorId, id, requestId);
    return entry;
  }

  async disableListEntry(type: "blacklist" | "graylist", id: string, operatorId: string, requestId: string) {
    if (type === "blacklist") {
      await this.repository.disableBlacklist(id);
    } else {
      await this.repository.disableGraylist(id);
    }
    this.audit(type.toUpperCase() + "_DISABLE", operatorId, id, requestId);
    return { success: true };
  }

  async queryRiskRules(input: QuerySecurityRiskDto) {
    return this.page(await this.repository.queryRiskRules(this.normalizePage(input)), input);
  }

  private async hitRateLimit(input: {
    tenantId?: string;
    userId?: string;
    ip: string;
    deviceFingerprint?: string;
    path: string;
    windowSeconds: number;
    limit: number;
  }): Promise<boolean> {
    const bucket = Math.floor(Date.now() / (input.windowSeconds * 1000));
    const keys = [
      `security:rate:ip:${input.ip}:${bucket}`,
      input.tenantId ? `security:rate:tenant:${input.tenantId}:${bucket}` : null,
      input.userId ? `security:rate:user:${input.userId}:${bucket}` : null,
      input.deviceFingerprint ? `security:rate:device:${input.deviceFingerprint}:${bucket}` : null,
      `security:rate:path:${input.path}:${bucket}`
    ].filter(Boolean) as string[];
    const redis = this.redis ?? getRedisClient();

    for (const key of keys) {
      const count = await redis.incr(key);
      if (count === 1) {
        await redis.expire(key, input.windowSeconds + 5);
      }
      if (count > input.limit) {
        return false;
      }
    }

    return true;
  }

  private async recordHit(
    req: RequestWithAuth,
    input: {
      ip: string;
      deviceFingerprint?: string;
      action: "BLACKLIST_BLOCK" | "GRAYLIST_HIT" | "RATE_LIMIT" | "DEVICE_SEEN" | "RULE_HIT";
      riskLevel: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
      reason: string;
      metadata?: Record<string, unknown>;
    }
  ): Promise<void> {
    await this.repository.createRiskHitLog({
      tenantId: req.auth?.tenantId ?? null,
      userId: req.auth?.userId ?? null,
      ip: input.ip,
      deviceFingerprint: input.deviceFingerprint ?? null,
      action: input.action,
      riskLevel: input.riskLevel,
      apiPath: req.path,
      method: req.method,
      requestId: String(req.res?.locals.requestId ?? "unknown"),
      reason: input.reason,
      metadata: input.metadata ?? null
    });
  }

  private extractDeviceFingerprint(req: Request): string | undefined {
    return req.header("x-device-fingerprint") ?? req.header("x-browser-fingerprint") ?? undefined;
  }

  private validateListInput(input: UpsertListEntryDto): void {
    for (const field of ["targetType", "targetValue", "reason"] as const) {
      if (!input[field]) {
        throw new AppError("VALIDATION_ERROR", `${field} is required`, 400);
      }
    }
  }

  private normalizePage(input: QuerySecurityRiskDto): QuerySecurityRiskDto {
    return {
      ...input,
      page: Math.max(1, Number(input.page ?? 1)),
      pageSize: Math.min(100, Math.max(1, Number(input.pageSize ?? 20)))
    };
  }

  private page<T>(result: { items: T[]; total: number }, input: QuerySecurityRiskDto) {
    const normalized = this.normalizePage(input);
    return { ...result, page: normalized.page, pageSize: normalized.pageSize };
  }

  private audit(action: string, operatorId: string, resourceId: string, requestId: string): void {
    writeAuditLog({
      operatorId,
      action,
      resourceType: "security_risk",
      resourceId,
      requestId,
      result: "SUCCESS"
    });
  }
}

export const securityRiskService = new SecurityRiskService();
