import { extractClientIp } from "../utils/ip-extractor";

describe("extractClientIp", () => {
  it("ignores forwarded headers when direct peer is not trusted", () => {
    const req = request("10.0.0.8", { "x-forwarded-for": "203.0.113.1" });

    expect(extractClientIp(req, ["127.0.0.1"]).ip).toBe("10.0.0.8");
  });

  it("uses x-forwarded-for only for trusted proxies", () => {
    const req = request("127.0.0.1", { "x-forwarded-for": "203.0.113.1, 10.0.0.8" });

    expect(extractClientIp(req, ["loopback"])).toMatchObject({
      ip: "203.0.113.1",
      trustedProxyUsed: true,
      source: "x-forwarded-for"
    });
  });

  it("matches trusted IPv4 CIDR proxies", () => {
    const req = request("10.1.2.3", { "x-real-ip": "198.51.100.20" });

    expect(extractClientIp(req, ["10.0.0.0/8"]).ip).toBe("198.51.100.20");
  });
});

function request(remoteAddress: string, headers: Record<string, string>) {
  return {
    socket: { remoteAddress },
    header: (name: string) => headers[name.toLowerCase()]
  } as never;
}
