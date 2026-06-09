import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from "typeorm";
import { ApprovalStatus } from "../enums/approval-status.enum";

@Entity("approval_record")
@Index("idx_approval_record_task_created", ["taskId", "createdAt"])
export class ApprovalRecord {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ name: "tenant_id", type: "uuid" })
  tenantId!: string;

  @Column({ name: "task_id", type: "uuid" })
  taskId!: string;

  @Column({ name: "from_status", type: "varchar", length: 32, nullable: true })
  fromStatus!: ApprovalStatus | null;

  @Column({ name: "to_status", type: "varchar", length: 32 })
  toStatus!: ApprovalStatus;

  @Column({ name: "operator_id", type: "varchar", length: 128 })
  operatorId!: string;

  @Column({ type: "varchar", length: 512, nullable: true })
  comment!: string | null;

  @Column({ name: "request_id", type: "varchar", length: 128 })
  requestId!: string;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;
}
