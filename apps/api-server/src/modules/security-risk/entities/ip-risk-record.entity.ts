import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn
} from "typeorm";

@Entity("ip_risk_record")
@Index("idx_ip_risk_record_ip", ["ip"])
@Index("idx_ip_risk_record_tenant_level", ["tenantId", "riskLevel"])
@Index("idx_ip_risk_record_last_seen", ["lastSeenAt"])
export class IpRiskRecord {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ name: "tenant_id", type: "uuid", nullable: true })
  tenantId!: string | null;

  @Column({ type: "varchar", length: 64 })
  ip!: string;

  @Column({ name: "user_agent", type: "varchar", length: 512, nullable: true })
  userAgent!: string | null;

  @Column({ type: "varchar", length: 64, nullable: true })
  country!: string | null;

  @Column({ type: "varchar", length: 64, nullable: true })
  region!: string | null;

  @Column({ type: "varchar", length: 128, nullable: true })
  asn!: string | null;

  @Column({ type: "varchar", length: 128, nullable: true })
  isp!: string | null;

  @Column({ name: "request_count", type: "int", default: 0 })
  requestCount!: number;

  @Column({ name: "blocked_count", type: "int", default: 0 })
  blockedCount!: number;

  @Column({ name: "risk_level", type: "varchar", length: 16, default: "LOW" })
  riskLevel!: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

  @Column({ name: "last_seen_at", type: "timestamptz" })
  lastSeenAt!: Date;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt!: Date;
}
