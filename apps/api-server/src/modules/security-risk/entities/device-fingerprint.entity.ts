import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn
} from "typeorm";

@Entity("device_fingerprint")
@Index("uk_device_fingerprint_id", ["fingerprintId"], { unique: true })
@Index("idx_device_fingerprint_tenant_user", ["tenantId", "userId"])
@Index("idx_device_fingerprint_risk", ["riskLevel"])
@Index("idx_device_fingerprint_tenant_created_at", ["tenantId", "createdAt"])
export class DeviceFingerprint {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ name: "fingerprint_id", type: "varchar", length: 128 })
  fingerprintId!: string;

  @Column({ name: "tenant_id", type: "uuid", nullable: true })
  tenantId!: string | null;

  @Column({ name: "user_id", type: "varchar", length: 128, nullable: true })
  userId!: string | null;

  @Column({ type: "varchar", length: 64, nullable: true })
  platform!: string | null;

  @Column({ name: "device_model", type: "varchar", length: 128, nullable: true })
  deviceModel!: string | null;

  @Column({ name: "os_version", type: "varchar", length: 64, nullable: true })
  osVersion!: string | null;

  @Column({ name: "app_version", type: "varchar", length: 64, nullable: true })
  appVersion!: string | null;

  @Column({ name: "browser_fingerprint", type: "varchar", length: 256, nullable: true })
  browserFingerprint!: string | null;

  @Column({ name: "risk_level", type: "varchar", length: 16, default: "LOW" })
  riskLevel!: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

  @Column({ name: "first_seen_at", type: "timestamptz" })
  firstSeenAt!: Date;

  @Column({ name: "last_seen_at", type: "timestamptz" })
  lastSeenAt!: Date;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt!: Date;
}
