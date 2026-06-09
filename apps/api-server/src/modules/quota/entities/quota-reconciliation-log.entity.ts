import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn
} from "typeorm";

@Entity("quota_reconciliation_log")
@Index("idx_quota_reconciliation_tenant_status", ["tenantId", "status"])
@Index("idx_quota_reconciliation_created_at", ["createdAt"])
export class QuotaReconciliationLog {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ name: "tenant_id", type: "uuid" })
  tenantId!: string;

  @Column({ type: "varchar", length: 32 })
  type!: "MISMATCH" | "ROLLBACK" | "MANUAL_SYNC";

  @Column({ type: "varchar", length: 32, default: "OPEN" })
  status!: "OPEN" | "FIXED" | "IGNORED";

  @Column({ name: "redis_remaining", type: "int" })
  redisRemaining!: number;

  @Column({ name: "redis_used", type: "int" })
  redisUsed!: number;

  @Column({ name: "postgres_remaining", type: "int" })
  postgresRemaining!: number;

  @Column({ name: "postgres_used", type: "int" })
  postgresUsed!: number;

  @Column({ name: "diff_remaining", type: "int" })
  diffRemaining!: number;

  @Column({ name: "diff_used", type: "int" })
  diffUsed!: number;

  @Column({ name: "request_id", type: "varchar", length: 128 })
  requestId!: string;

  @Column({ name: "handled_by", type: "varchar", length: 128, nullable: true })
  handledBy!: string | null;

  @Column({ name: "handled_at", type: "timestamptz", nullable: true })
  handledAt!: Date | null;

  @Column({ name: "handle_note", type: "varchar", length: 512, nullable: true })
  handleNote!: string | null;

  @Column({ type: "jsonb", nullable: true })
  metadata!: Record<string, unknown> | null;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt!: Date;
}
