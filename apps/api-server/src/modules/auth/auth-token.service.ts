import { randomBytes, randomUUID, createHash } from "node:crypto";
import jwt, { type SignOptions } from "jsonwebtoken";
import { loadConfig } from "../../config/env";

export interface AccessTokenClaims {
  sub: string;
  tenantId: string;
  jti: string;
}

export interface IssuedRefreshToken {
  rawToken: string;
  tokenHash: string;
  familyId: string;
  expiresAt: Date;
}

// Token service owns signing and hashing so raw refresh tokens are never persisted.
export class AuthTokenService {
  private readonly config = loadConfig();

  signAccessToken(userId: string, tenantId: string): string {
    const options: SignOptions = {
      expiresIn: this.config.jwt.accessExpiresIn as SignOptions["expiresIn"],
      jwtid: randomUUID()
    };

    return jwt.sign({ tenantId }, this.config.jwt.accessSecret, {
      ...options,
      subject: userId
    });
  }

  verifyAccessToken(token: string): AccessTokenClaims {
    const payload = jwt.verify(token, this.config.jwt.accessSecret) as jwt.JwtPayload;

    return {
      sub: String(payload.sub),
      tenantId: String(payload.tenantId),
      jti: String(payload.jti)
    };
  }

  createRefreshToken(familyId: string = randomUUID()): IssuedRefreshToken {
    const rawToken = randomBytes(48).toString("base64url");
    const expiresAt = new Date(Date.now() + this.config.jwt.refreshTokenDays * 24 * 60 * 60 * 1000);

    return {
      rawToken,
      tokenHash: this.hashRefreshToken(rawToken),
      familyId,
      expiresAt
    };
  }

  hashRefreshToken(rawToken: string): string {
    return createHash("sha256").update(rawToken).digest("hex");
  }
}

export const authTokenService = new AuthTokenService();
