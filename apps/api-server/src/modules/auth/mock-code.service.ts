import { randomInt } from "node:crypto";
import { AppError } from "../../middlewares/error.middleware";
import { LoginChannel } from "./enums/login-channel.enum";

interface CodeRecord {
  tenantId: string;
  target: string;
  code: string;
  channel: LoginChannel;
  expiresAt: number;
}

const codeStore = new Map<string, CodeRecord>();

// This mock sender preserves the verification flow while real email/SMS providers are not connected yet.
export class MockCodeService {
  sendCode(tenantId: string, target: string, channel: LoginChannel): string {
    const code = String(randomInt(100000, 999999));
    codeStore.set(this.key(tenantId, target, channel), {
      tenantId,
      target,
      code,
      channel,
      expiresAt: Date.now() + 5 * 60 * 1000
    });

    return code;
  }

  verifyCode(tenantId: string, target: string, channel: LoginChannel, code: string): void {
    const key = this.key(tenantId, target, channel);
    const record = codeStore.get(key);

    if (!record || record.expiresAt < Date.now() || record.code !== code) {
      throw new AppError("AUTH_CODE_INVALID", "Invalid verification code", 400);
    }

    codeStore.delete(key);
  }

  private key(tenantId: string, target: string, channel: LoginChannel): string {
    return `${tenantId}:${channel}:${target}`;
  }
}

