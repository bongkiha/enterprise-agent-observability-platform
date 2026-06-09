import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn
} from "typeorm";
import { UserStatus } from "../enums/user-status.enum";

@Entity("sys_user")
@Index("uk_sys_user_tenant_username", ["tenantId", "username"], { unique: true })
@Index("uk_sys_user_tenant_email", ["tenantId", "email"], { unique: true })
@Index("uk_sys_user_tenant_phone", ["tenantId", "phone"], { unique: true })
@Index("idx_sys_user_tenant_status", ["tenantId", "status"])
export class SysUser {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ name: "tenant_id", type: "uuid" })
  tenantId!: string;

  @Column({ type: "varchar", length: 64 })
  username!: string;

  @Column({ type: "varchar", length: 128, nullable: true })
  email!: string | null;

  @Column({ type: "varchar", length: 32, nullable: true })
  phone!: string | null;

  @Column({ name: "password_hash", type: "varchar", length: 255 })
  passwordHash!: string;

  @Column({ type: "varchar", length: 32, default: UserStatus.ACTIVE })
  status!: UserStatus;

  @Column({ name: "last_login_at", type: "timestamptz", nullable: true })
  lastLoginAt!: Date | null;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt!: Date;
}

