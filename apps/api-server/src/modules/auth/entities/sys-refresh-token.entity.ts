import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn
} from "typeorm";
import { RefreshTokenStatus } from "../enums/refresh-token-status.enum";

@Entity("sys_refresh_token")
@Index("uk_sys_refresh_token_hash", ["tokenHash"], { unique: true })
@Index("idx_sys_refresh_token_user_status", ["userId", "status"])
@Index("idx_sys_refresh_token_family", ["familyId"])
@Index("idx_sys_refresh_token_expires_at", ["expiresAt"])
export class SysRefreshToken {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ name: "tenant_id", type: "uuid" })
  tenantId!: string;

  @Column({ name: "user_id", type: "uuid" })
  userId!: string;

  @Column({ name: "token_hash", type: "varchar", length: 128 })
  tokenHash!: string;

  @Column({ name: "family_id", type: "uuid" })
  familyId!: string;

  @Column({ name: "rotated_from_id", type: "uuid", nullable: true })
  rotatedFromId!: string | null;

  @Column({ type: "varchar", length: 32, default: RefreshTokenStatus.ACTIVE })
  status!: RefreshTokenStatus;

  @Column({ name: "expires_at", type: "timestamptz" })
  expiresAt!: Date;

  @Column({ type: "varchar", length: 64, nullable: true })
  ip!: string | null;

  @Column({ name: "user_agent", type: "varchar", length: 512, nullable: true })
  userAgent!: string | null;

  @Column({ name: "device_fingerprint", type: "varchar", length: 128, nullable: true })
  deviceFingerprint!: string | null;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @Column({ name: "rotated_at", type: "timestamptz", nullable: true })
  rotatedAt!: Date | null;

  @Column({ name: "revoked_at", type: "timestamptz", nullable: true })
  revokedAt!: Date | null;
}

