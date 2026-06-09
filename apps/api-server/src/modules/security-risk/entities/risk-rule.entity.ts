import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";

@Entity("risk_rule")
@Index("idx_risk_rule_enabled", ["enabled", "scope"])
export class RiskRule {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ type: "varchar", length: 128 })
  name!: string;

  @Column({ type: "varchar", length: 32 })
  scope!: "IP" | "DEVICE" | "USER" | "API";

  @Column({ name: "risk_level", type: "varchar", length: 16, default: "MEDIUM" })
  riskLevel!: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

  @Column({ type: "varchar", length: 32 })
  action!: "LOG" | "GRAYLIST" | "BLACKLIST" | "APPROVAL";

  @Column({ type: "jsonb", nullable: true })
  conditions!: Record<string, unknown> | null;

  @Column({ type: "boolean", default: true })
  enabled!: boolean;

  @Column({ name: "created_by", type: "varchar", length: 128 })
  createdBy!: string;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt!: Date;
}
