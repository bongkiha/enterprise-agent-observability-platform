import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn
} from "typeorm";

@Entity("tenant_quota")
@Index("uk_tenant_quota_tenant", ["tenantId"], { unique: true })
@Index("idx_tenant_quota_remaining", ["remainingQuota"])
export class TenantQuota {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ name: "tenant_id", type: "uuid" })
  tenantId!: string;

  @Column({ name: "total_quota", type: "int", default: 0 })
  totalQuota!: number;

  @Column({ name: "remaining_quota", type: "int", default: 0 })
  remainingQuota!: number;

  @Column({ name: "used_quota", type: "int", default: 0 })
  usedQuota!: number;

  @Column({ name: "agent_daily_limit", type: "int", default: 10000 })
  agentDailyLimit!: number;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt!: Date;
}

