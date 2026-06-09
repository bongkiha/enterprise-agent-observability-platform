import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from "typeorm";

@Entity("tenant_quota_ledger")
@Index("uk_tenant_quota_ledger_request", ["requestId"], { unique: true })
@Index("idx_tenant_quota_ledger_tenant_created_at", ["tenantId", "createdAt"])
@Index("idx_tenant_quota_ledger_agent_created_at", ["tenantId", "agentId", "createdAt"])
export class TenantQuotaLedger {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ name: "tenant_id", type: "uuid" })
  tenantId!: string;

  @Column({ name: "agent_id", type: "varchar", length: 128 })
  agentId!: string;

  @Column({ name: "task_id", type: "uuid", nullable: true })
  taskId!: string | null;

  @Column({ name: "request_id", type: "varchar", length: 128 })
  requestId!: string;

  @Column({ type: "int" })
  amount!: number;

  @Column({ name: "remaining_after", type: "int" })
  remainingAfter!: number;

  @Column({ name: "used_after", type: "int" })
  usedAfter!: number;

  @Column({ type: "varchar", length: 32, default: "DEDUCT" })
  type!: "DEDUCT" | "ROLLBACK" | "RECHARGE";

  @Column({ type: "varchar", length: 32, default: "PENDING_PERSIST" })
  status!: "PENDING_PERSIST" | "PERSISTED" | "FAILED";

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;
}

