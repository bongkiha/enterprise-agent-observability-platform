import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import { ApprovalStatus } from "../enums/approval-status.enum";

@Entity("approval_task")
@Index("idx_approval_task_tenant_status", ["tenantId", "status"])
@Index("idx_approval_task_tenant_created_at", ["tenantId", "createdAt"])
@Index("idx_approval_task_approver_status", ["approverId", "status"])
@Index("idx_approval_task_timeout", ["status", "expiresAt"])
export class ApprovalTask {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ name: "tenant_id", type: "uuid" })
  tenantId!: string;

  @Column({ name: "applicant_id", type: "varchar", length: 128 })
  applicantId!: string;

  @Column({ name: "approver_id", type: "varchar", length: 128, nullable: true })
  approverId!: string | null;

  @Column({ type: "varchar", length: 128 })
  title!: string;

  @Column({ type: "varchar", length: 32 })
  category!: "TOOL_CALL" | "RISK_EVENT" | "SECURITY_TICKET" | "MANUAL";

  @Column({ name: "risk_level", type: "varchar", length: 16, default: "HIGH" })
  riskLevel!: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";

  @Column({ type: "varchar", length: 32, default: ApprovalStatus.PENDING })
  status!: ApprovalStatus;

  @Column({ name: "resource_type", type: "varchar", length: 64 })
  resourceType!: string;

  @Column({ name: "resource_id", type: "varchar", length: 128 })
  resourceId!: string;

  @Column({ type: "jsonb", nullable: true })
  payload!: Record<string, unknown> | null;

  @Column({ name: "expires_at", type: "timestamptz" })
  expiresAt!: Date;

  @Column({ name: "decided_at", type: "timestamptz", nullable: true })
  decidedAt!: Date | null;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt!: Date;
}
