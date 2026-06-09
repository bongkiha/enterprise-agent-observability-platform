import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from "typeorm";

@Entity("risk_hit_log")
@Index("idx_risk_hit_log_tenant_created", ["tenantId", "createdAt"])
@Index("idx_risk_hit_log_action", ["action", "createdAt"])
@Index("idx_risk_hit_log_ip", ["ip", "createdAt"])
export class RiskHitLog {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ name: "tenant_id", type: "uuid", nullable: true })
  tenantId!: string | null;

  @Column({ name: "user_id", type: "varchar", length: 128, nullable: true })
  userId!: string | null;

  @Column({ type: "varchar", length: 64 })
  ip!: string;

  @Column({ name: "device_fingerprint", type: "varchar", length: 128, nullable: true })
  deviceFingerprint!: string | null;

  @Column({ type: "varchar", length: 32 })
  action!: "BLACKLIST_BLOCK" | "GRAYLIST_HIT" | "RATE_LIMIT" | "DEVICE_SEEN" | "RULE_HIT";

  @Column({ name: "risk_level", type: "varchar", length: 16, default: "MEDIUM" })
  riskLevel!: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

  @Column({ name: "api_path", type: "varchar", length: 256 })
  apiPath!: string;

  @Column({ type: "varchar", length: 16 })
  method!: string;

  @Column({ name: "request_id", type: "varchar", length: 128 })
  requestId!: string;

  @Column({ type: "varchar", length: 512, nullable: true })
  reason!: string | null;

  @Column({ type: "jsonb", nullable: true })
  metadata!: Record<string, unknown> | null;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;
}
