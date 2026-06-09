import { AuthTokenService } from "../auth-token.service";

describe("AuthTokenService", () => {
  it("signs and verifies access tokens with tenant identity", () => {
    const service = new AuthTokenService();

    const token = service.signAccessToken("user-1", "tenant-1");
    const claims = service.verifyAccessToken(token);

    expect(claims.sub).toBe("user-1");
    expect(claims.tenantId).toBe("tenant-1");
    expect(claims.jti).toBeTruthy();
  });

  it("hashes refresh tokens without exposing the raw token", () => {
    const service = new AuthTokenService();

    const issued = service.createRefreshToken("family-1");

    expect(issued.rawToken).not.toBe(issued.tokenHash);
    expect(service.hashRefreshToken(issued.rawToken)).toBe(issued.tokenHash);
    expect(issued.familyId).toBe("family-1");
  });
});

