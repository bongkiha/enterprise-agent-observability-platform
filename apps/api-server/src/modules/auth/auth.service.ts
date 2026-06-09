import bcrypt from "bcryptjs";
import { AppError } from "../../middlewares/error.middleware";
import { writeAuditLog } from "../audit/audit.service";
import { rbacService } from "../rbac/rbac.service";
import { AuthRepository } from "./auth.repository";
import { authTokenService } from "./auth-token.service";
import type { CodeLoginDto, SendCodeDto } from "./dto/code-login.dto";
import type { PasswordLoginDto } from "./dto/password-login.dto";
import type { ConfirmQrLoginDto } from "./dto/qr-login.dto";
import type { RefreshTokenDto } from "./dto/refresh-token.dto";
import type { RegisterDto } from "./dto/register.dto";
import { SysUser } from "./entities/sys-user.entity";
import { LoginChannel } from "./enums/login-channel.enum";
import { RefreshTokenStatus } from "./enums/refresh-token-status.enum";
import { UserStatus } from "./enums/user-status.enum";
import { MockCodeService } from "./mock-code.service";
import { QrLoginSessionService } from "./qr-login-session.service";

export interface RequestMeta {
  requestId: string;
  ip?: string;
  userAgent?: string;
}

export interface AuthResult {
  user: Pick<SysUser, "id" | "tenantId" | "username" | "email" | "phone" | "status">;
  accessToken: string;
  refreshToken: string;
  permissions: string[];
}

// AuthService owns identity verification, refresh token lifecycle, and audit logging.
export class AuthService {
  constructor(
    private readonly repository = new AuthRepository(),
    private readonly codeService = new MockCodeService(),
    private readonly qrService = new QrLoginSessionService()
  ) {}

  async register(dto: RegisterDto, meta: RequestMeta): Promise<AuthResult> {
    this.assertRequired(dto.tenantId, "tenantId");
    this.assertRequired(dto.username, "username");
    this.assertRequired(dto.password, "password");

    const existing = await this.repository.findUserByIdentity(dto.tenantId, dto.username);
    if (existing) {
      throw new AppError("AUTH_USER_EXISTS", "User already exists", 409);
    }

    const user = await this.repository.createUser({
      tenantId: dto.tenantId,
      username: dto.username,
      email: dto.email ?? null,
      phone: dto.phone ?? null,
      passwordHash: await bcrypt.hash(dto.password, 10),
      status: UserStatus.ACTIVE
    });

    const result = await this.issueAuthResult(user, meta, undefined);
    writeAuditLog({
      tenantId: user.tenantId,
      operatorId: user.id,
      action: "AUTH_REGISTER",
      resourceType: "sys_user",
      resourceId: user.id,
      requestId: meta.requestId,
      ip: meta.ip,
      result: "SUCCESS"
    });

    return result;
  }

  async loginWithPassword(dto: PasswordLoginDto, meta: RequestMeta): Promise<AuthResult> {
    this.assertRequired(dto.tenantId, "tenantId");
    this.assertRequired(dto.identity, "identity");
    this.assertRequired(dto.password, "password");

    const user = await this.repository.findUserByIdentity(dto.tenantId, dto.identity);
    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      writeAuditLog({
        tenantId: dto.tenantId,
        action: "AUTH_PASSWORD_LOGIN",
        resourceType: "sys_user",
        requestId: meta.requestId,
        ip: meta.ip,
        result: "FAILED",
        reason: "bad_credentials"
      });
      throw new AppError("AUTH_BAD_CREDENTIALS", "Invalid credentials", 401);
    }

    this.assertUserCanLogin(user);
    const result = await this.issueAuthResult(user, meta, dto.deviceFingerprint);
    await this.repository.updateLastLoginAt(user.id);
    writeAuditLog({
      tenantId: user.tenantId,
      operatorId: user.id,
      action: "AUTH_PASSWORD_LOGIN",
      resourceType: "sys_user",
      resourceId: user.id,
      requestId: meta.requestId,
      ip: meta.ip,
      result: "SUCCESS"
    });

    return result;
  }

  async sendEmailCode(dto: SendCodeDto): Promise<{ target: string; mockCode: string; expiresIn: number }> {
    this.assertRequired(dto.tenantId, "tenantId");
    this.assertRequired(dto.target, "target");
    return {
      target: dto.target,
      mockCode: this.codeService.sendCode(dto.tenantId, dto.target, LoginChannel.EMAIL),
      expiresIn: 300
    };
  }

  async loginWithEmailCode(dto: CodeLoginDto, meta: RequestMeta): Promise<AuthResult> {
    this.codeService.verifyCode(dto.tenantId, dto.target, LoginChannel.EMAIL, dto.code);
    const user = await this.repository.findUserByEmail(dto.tenantId, dto.target);
    return this.loginWithVerifiedCode(user, "AUTH_EMAIL_CODE_LOGIN", meta, dto.deviceFingerprint);
  }

  async sendSmsCode(dto: SendCodeDto): Promise<{ target: string; mockCode: string; expiresIn: number }> {
    this.assertRequired(dto.tenantId, "tenantId");
    this.assertRequired(dto.target, "target");
    return {
      target: dto.target,
      mockCode: this.codeService.sendCode(dto.tenantId, dto.target, LoginChannel.SMS),
      expiresIn: 300
    };
  }

  async loginWithSmsCode(dto: CodeLoginDto, meta: RequestMeta): Promise<AuthResult> {
    this.codeService.verifyCode(dto.tenantId, dto.target, LoginChannel.SMS, dto.code);
    const user = await this.repository.findUserByPhone(dto.tenantId, dto.target);
    return this.loginWithVerifiedCode(user, "AUTH_SMS_CODE_LOGIN", meta, dto.deviceFingerprint);
  }

  createQrSession() {
    const session = this.qrService.createSession();
    return {
      sessionId: session.sessionId,
      sessionToken: session.sessionToken,
      status: session.status,
      expiresAt: new Date(session.expiresAt).toISOString()
    };
  }

  getQrSession(sessionId: string) {
    const session = this.qrService.getSession(sessionId);
    return {
      sessionId: session.sessionId,
      status: session.status,
      expiresAt: new Date(session.expiresAt).toISOString(),
      tokenPair: session.tokenPair
    };
  }

  async confirmQrSession(dto: ConfirmQrLoginDto, meta: RequestMeta) {
    const user = await this.repository.findUserById(dto.tenantId, dto.userId);
    if (!user) {
      throw new AppError("AUTH_USER_NOT_FOUND", "User not found", 404);
    }

    this.assertUserCanLogin(user);
    const authResult = await this.issueAuthResult(user, meta, dto.deviceFingerprint);
    const session = this.qrService.confirmSession(dto.sessionId, {
      accessToken: authResult.accessToken,
      refreshToken: authResult.refreshToken
    });

    writeAuditLog({
      tenantId: user.tenantId,
      operatorId: user.id,
      action: "AUTH_QR_LOGIN_CONFIRM",
      resourceType: "sys_user",
      resourceId: user.id,
      requestId: meta.requestId,
      ip: meta.ip,
      result: "SUCCESS"
    });

    return {
      sessionId: session.sessionId,
      status: session.status
    };
  }

  async refreshToken(dto: RefreshTokenDto, meta: RequestMeta): Promise<AuthResult> {
    this.assertRequired(dto.refreshToken, "refreshToken");
    const tokenHash = authTokenService.hashRefreshToken(dto.refreshToken);
    const stored = await this.repository.findRefreshTokenByHash(tokenHash);

    if (!stored) {
      throw new AppError("AUTH_REFRESH_INVALID", "Invalid refresh token", 401);
    }

    if (stored.status !== RefreshTokenStatus.ACTIVE) {
      await this.repository.revokeRefreshTokenFamily(stored.familyId);
      throw new AppError("AUTH_REFRESH_REUSED", "Refresh token reuse detected", 401);
    }

    if (stored.expiresAt.getTime() < Date.now()) {
      await this.repository.revokeRefreshToken(tokenHash);
      throw new AppError("AUTH_REFRESH_EXPIRED", "Refresh token expired", 401);
    }

    const user = await this.repository.findUserById(stored.tenantId, stored.userId);
    if (!user) {
      throw new AppError("AUTH_USER_NOT_FOUND", "User not found", 404);
    }

    this.assertUserCanLogin(user);
    const issued = authTokenService.createRefreshToken(stored.familyId);
    await this.repository.rotateRefreshToken(stored, {
      tenantId: user.tenantId,
      userId: user.id,
      tokenHash: issued.tokenHash,
      familyId: issued.familyId,
      expiresAt: issued.expiresAt,
      ip: meta.ip,
      userAgent: meta.userAgent,
      deviceFingerprint: dto.deviceFingerprint
    });

    writeAuditLog({
      tenantId: user.tenantId,
      operatorId: user.id,
      action: "AUTH_REFRESH_TOKEN_ROTATE",
      resourceType: "sys_refresh_token",
      resourceId: stored.id,
      requestId: meta.requestId,
      ip: meta.ip,
      result: "SUCCESS"
    });

    return this.toAuthResult(user, authTokenService.signAccessToken(user.id, user.tenantId), issued.rawToken);
  }

  async logout(refreshToken: string, meta: RequestMeta): Promise<{ success: true }> {
    this.assertRequired(refreshToken, "refreshToken");
    await this.repository.revokeRefreshToken(authTokenService.hashRefreshToken(refreshToken));
    writeAuditLog({
      action: "AUTH_LOGOUT",
      resourceType: "sys_refresh_token",
      requestId: meta.requestId,
      ip: meta.ip,
      result: "SUCCESS"
    });

    return { success: true };
  }

  async getMe(tenantId: string, userId: string) {
    const user = await this.repository.findUserById(tenantId, userId);
    if (!user) {
      throw new AppError("AUTH_USER_NOT_FOUND", "User not found", 404);
    }

    return {
      user: this.toSafeUser(user),
      permissions: await rbacService.getPermissionCodes(tenantId, userId),
      menus: await rbacService.getMenus(tenantId, userId)
    };
  }

  private async loginWithVerifiedCode(
    user: SysUser | null,
    action: string,
    meta: RequestMeta,
    deviceFingerprint?: string
  ): Promise<AuthResult> {
    if (!user) {
      throw new AppError("AUTH_USER_NOT_FOUND", "User not found", 404);
    }

    this.assertUserCanLogin(user);
    const result = await this.issueAuthResult(user, meta, deviceFingerprint);
    await this.repository.updateLastLoginAt(user.id);
    writeAuditLog({
      tenantId: user.tenantId,
      operatorId: user.id,
      action,
      resourceType: "sys_user",
      resourceId: user.id,
      requestId: meta.requestId,
      ip: meta.ip,
      result: "SUCCESS"
    });

    return result;
  }

  private async issueAuthResult(
    user: SysUser,
    meta: RequestMeta,
    deviceFingerprint?: string
  ): Promise<AuthResult> {
    const issued = authTokenService.createRefreshToken();
    await this.repository.createRefreshToken({
      tenantId: user.tenantId,
      userId: user.id,
      tokenHash: issued.tokenHash,
      familyId: issued.familyId,
      expiresAt: issued.expiresAt,
      ip: meta.ip,
      userAgent: meta.userAgent,
      deviceFingerprint
    });

    return this.toAuthResult(user, authTokenService.signAccessToken(user.id, user.tenantId), issued.rawToken);
  }

  private async toAuthResult(
    user: SysUser,
    accessToken: string,
    refreshToken: string
  ): Promise<AuthResult> {
    return {
      user: this.toSafeUser(user),
      accessToken,
      refreshToken,
      permissions: await rbacService.getPermissionCodes(user.tenantId, user.id)
    };
  }

  private toSafeUser(user: SysUser): AuthResult["user"] {
    return {
      id: user.id,
      tenantId: user.tenantId,
      username: user.username,
      email: user.email,
      phone: user.phone,
      status: user.status
    };
  }

  private assertUserCanLogin(user: SysUser): void {
    if (user.status !== UserStatus.ACTIVE) {
      throw new AppError("AUTH_USER_DISABLED", "User cannot login", 403);
    }
  }

  private assertRequired(value: unknown, field: string): void {
    if (value === undefined || value === null || value === "") {
      throw new AppError("VALIDATION_ERROR", `${field} is required`, 400);
    }
  }
}

export const authService = new AuthService();

