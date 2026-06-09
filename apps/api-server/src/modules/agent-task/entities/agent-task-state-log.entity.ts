import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from "typeorm";
import { AgentTaskStatus } from "../enums/agent-task-status.enum";

@Entity("agent_task_state_log")
@Index("idx_agent_task_state_log_task_created_at", ["taskId", "createdAt"])
@Index("idx_agent_task_state_log_tenant_created_at", ["tenantId", "createdAt"])
export class AgentTaskStateLog {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ name: "tenant_id", type: "uuid" })
  tenantId!: string;

  @Column({ name: "task_id", type: "uuid" })
  taskId!: string;

  @Column({ name: "from_status", type: "varchar", length: 32, nullable: true })
  fromStatus!: AgentTaskStatus | null;

  @Column({ name: "to_status", type: "varchar", length: 32 })
  toStatus!: AgentTaskStatus;

  @Column({ name: "operator_id", type: "varchar", length: 128 })
  operatorId!: string;

  @Column({ type: "varchar", length: 512, nullable: true })
  reason!: string | null;

  @Column({ name: "request_id", type: "varchar", length: 128 })
  requestId!: string;

  @Column({ type: "jsonb", nullable: true })
  metadata!: Record<string, unknown> | null;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;
}

