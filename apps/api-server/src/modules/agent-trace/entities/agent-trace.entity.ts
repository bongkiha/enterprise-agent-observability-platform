import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from "typeorm";

@Entity("agent_trace")
@Index("uk_agent_trace_trace_id", ["traceId"], { unique: true })
@Index("idx_agent_trace_tenant_agent_created_at", ["tenantId", "agentId", "createdAt"])
@Index("idx_agent_trace_tenant_task_created_at", ["tenantId", "taskId", "createdAt"])
@Index("idx_agent_trace_created_at", ["createdAt"])
export class AgentTrace {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ name: "tenant_id", type: "uuid" })
  tenantId!: string;

  @Column({ name: "trace_id", type: "varchar", length: 128 })
  traceId!: string;

  @Column({ name: "agent_id", type: "varchar", length: 128 })
  agentId!: string;

  @Column({ name: "task_id", type: "uuid" })
  taskId!: string;

  @Column({ name: "operator_id", type: "varchar", length: 128 })
  operatorId!: string;

  @Column({ name: "started_at", type: "timestamptz" })
  startedAt!: Date;

  @Column({ name: "ended_at", type: "timestamptz", nullable: true })
  endedAt!: Date | null;

  @Column({ type: "varchar", length: 32, default: "RUNNING" })
  status!: "RUNNING" | "COMPLETED" | "FAILED";

  @Column({ type: "jsonb", nullable: true })
  metadata!: Record<string, unknown> | null;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;
}

