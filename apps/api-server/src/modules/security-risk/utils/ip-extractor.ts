import type { Request } from "express";

export interface IpExtractionResult {
  ip: string;
  trustedProxyUsed: boolean;
  source: "socket" | "x-forwarded-for" | "x-real-ip";
}

// Client IP is taken from forwarding headers only when the direct peer is a configured trusted proxy.
export function extractClientIp(req: Request, trustedProxies: string[]): IpExtractionResult {
  const remoteIp = normalizeIp(req.socket.remoteAddress ?? req.ip ?? "");
  if (isTrustedProxy(remoteIp, trustedProxies)) {
    const forwardedFor = req.header("x-forwarded-for")?.split(",")[0]?.trim();
    if (forwardedFor) {
      return { ip: normalizeIp(forwardedFor), trustedProxyUsed: true, source: "x-forwarded-for" };
    }

    const realIp = req.header("x-real-ip");
    if (realIp) {
      return { ip: normalizeIp(realIp), trustedProxyUsed: true, source: "x-real-ip" };
    }
  }

  return { ip: remoteIp || "unknown", trustedProxyUsed: false, source: "socket" };
}

export function normalizeIp(ip: string): string {
  return ip.replace(/^::ffff:/, "").replace(/^\[|\]$/g, "");
}

export function isTrustedProxy(ip: string, trustedProxies: string[]): boolean {
  if (!ip) {
    return false;
  }

  return trustedProxies.some((proxy) => {
    const trimmed = proxy.trim();
    if (!trimmed) {
      return false;
    }
    if (trimmed === ip) {
      return true;
    }
    if (trimmed === "loopback") {
      return ["127.0.0.1", "::1"].includes(ip);
    }
    if (trimmed.includes("/")) {
      return matchIpv4Cidr(ip, trimmed);
    }
    return false;
  });
}

function matchIpv4Cidr(ip: string, cidr: string): boolean {
  const [base, prefixRaw] = cidr.split("/");
  const prefix = Number(prefixRaw);
  const ipNumber = ipv4ToNumber(ip);
  const baseNumber = ipv4ToNumber(base);
  if (ipNumber === null || baseNumber === null || prefix < 0 || prefix > 32) {
    return false;
  }

  const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  return (ipNumber & mask) === (baseNumber & mask);
}

function ipv4ToNumber(ip: string): number | null {
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) {
    return null;
  }
  return parts.reduce((acc, part) => ((acc << 8) + part) >>> 0, 0);
}
