import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn
} from "typeorm";
import { AgentTaskStatus } from "../enums/agent-task-status.enum";

@Entity("agent_task")
@Index("idx_agent_task_tenant_status", ["tenantId", "status"])
@Index("idx_agent_task_tenant_created_at", ["tenantId", "createdAt"])
@Index("idx_agent_task_agent", ["tenantId", "agentId"])
export class AgentTask {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ name: "tenant_id", type: "uuid" })
  tenantId!: string;

  @Column({ name: "agent_id", type: "varchar", length: 128 })
  agentId!: string;

  @Column({ name: "agent_version_id", type: "varchar", length: 128, nullable: true })
  agentVersionId!: string | null;

  @Column({ name: "operator_id", type: "varchar", length: 128 })
  operatorId!: string;

  @Column({ name: "trace_id", type: "varchar", length: 128, nullable: true })
  traceId!: string | null;

  @Column({ type: "varchar", length: 32, default: AgentTaskStatus.CREATED })
  status!: AgentTaskStatus;

  @Column({ type: "text" })
  prompt!: string;

  @Column({ name: "result_summary", type: "text", nullable: true })
  resultSummary!: string | null;

  @Column({ name: "failure_reason", type: "varchar", length: 512, nullable: true })
  failureReason!: string | null;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt!: Date;
}

