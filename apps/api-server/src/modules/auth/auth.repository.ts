import { type EntityManager } from "typeorm";
import { AppDataSource } from "../../config/data-source";
import { SysRefreshToken } from "./entities/sys-refresh-token.entity";
import { SysUser } from "./entities/sys-user.entity";
import { RefreshTokenStatus } from "./enums/refresh-token-status.enum";

export interface CreateRefreshTokenInput {
  tenantId: string;
  userId: string;
  tokenHash: string;
  familyId: string;
  rotatedFromId?: string | null;
  expiresAt: Date;
  ip?: string;
  userAgent?: string;
  deviceFingerprint?: string;
}

// AuthRepository hides TypeORM details from login and token business logic.
export class AuthRepository {
  async createUser(input: Partial<SysUser>): Promise<SysUser> {
    const repo = AppDataSource.getRepository(SysUser);
    return repo.save(repo.create(input));
  }

  async findUserByIdentity(tenantId: string, identity: string): Promise<SysUser | null> {
    return AppDataSource.getRepository(SysUser)
      .createQueryBuilder("user")
      .where("user.tenantId = :tenantId", { tenantId })
      .andWhere("(user.username = :identity OR user.email = :identity OR user.phone = :identity)", {
        identity
      })
      .getOne();
  }

  async findUserByEmail(tenantId: string, email: string): Promise<SysUser | null> {
    return AppDataSource.getRepository(SysUser).findOne({ where: { tenantId, email } });
  }

  async findUserByPhone(tenantId: string, phone: string): Promise<SysUser | null> {
    return AppDataSource.getRepository(SysUser).findOne({ where: { tenantId, phone } });
  }

  async findUserById(tenantId: string, userId: string): Promise<SysUser | null> {
    return AppDataSource.getRepository(SysUser).findOne({ where: { tenantId, id: userId } });
  }

  async updateLastLoginAt(userId: string): Promise<void> {
    await AppDataSource.getRepository(SysUser).update(userId, { lastLoginAt: new Date() });
  }

  async findRefreshTokenByHash(tokenHash: string): Promise<SysRefreshToken | null> {
    return AppDataSource.getRepository(SysRefreshToken).findOne({ where: { tokenHash } });
  }

  async createRefreshToken(input: CreateRefreshTokenInput, manager?: EntityManager) {
    const repo = (manager ?? AppDataSource.manager).getRepository(SysRefreshToken);

    return repo.save(
      repo.create({
        tenantId: input.tenantId,
        userId: input.userId,
        tokenHash: input.tokenHash,
        familyId: input.familyId,
        rotatedFromId: input.rotatedFromId ?? null,
        status: RefreshTokenStatus.ACTIVE,
        expiresAt: input.expiresAt,
        ip: input.ip ?? null,
        userAgent: input.userAgent ?? null,
        deviceFingerprint: input.deviceFingerprint ?? null
      })
    );
  }

  async rotateRefreshToken(
    current: SysRefreshToken,
    next: CreateRefreshTokenInput
  ): Promise<SysRefreshToken> {
    return AppDataSource.transaction(async (manager) => {
      await manager.getRepository(SysRefreshToken).update(current.id, {
        status: RefreshTokenStatus.ROTATED,
        rotatedAt: new Date()
      });

      return this.createRefreshToken({ ...next, rotatedFromId: current.id }, manager);
    });
  }

  async revokeRefreshToken(tokenHash: string): Promise<void> {
    await AppDataSource.getRepository(SysRefreshToken).update(
      { tokenHash, status: RefreshTokenStatus.ACTIVE },
      { status: RefreshTokenStatus.REVOKED, revokedAt: new Date() }
    );
  }

  async revokeRefreshTokenFamily(familyId: string): Promise<void> {
    await AppDataSource.getRepository(SysRefreshToken).update(
      { familyId },
      { status: RefreshTokenStatus.REVOKED, revokedAt: new Date() }
    );
  }
}

