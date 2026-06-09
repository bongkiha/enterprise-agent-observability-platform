import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from "typeorm";

@Entity("agent_trace_span")
@Index("uk_agent_trace_span_span_id", ["spanId"], { unique: true })
@Index("idx_agent_trace_span_trace_started_at", ["traceId", "startedAt"])
@Index("idx_agent_trace_span_tenant_task", ["tenantId", "taskId"])
export class AgentTraceSpan {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ name: "tenant_id", type: "uuid" })
  tenantId!: string;

  @Column({ name: "trace_id", type: "varchar", length: 128 })
  traceId!: string;

  @Column({ name: "span_id", type: "varchar", length: 128 })
  spanId!: string;

  @Column({ name: "parent_span_id", type: "varchar", length: 128, nullable: true })
  parentSpanId!: string | null;

  @Column({ name: "agent_id", type: "varchar", length: 128 })
  agentId!: string;

  @Column({ name: "task_id", type: "uuid" })
  taskId!: string;

  @Column({ type: "varchar", length: 128 })
  name!: string;

  @Column({ type: "varchar", length: 64 })
  kind!: "AGENT" | "MODEL" | "TOOL" | "SYSTEM";

  @Column({ name: "started_at", type: "timestamptz" })
  startedAt!: Date;

  @Column({ name: "ended_at", type: "timestamptz", nullable: true })
  endedAt!: Date | null;

  @Column({ name: "latency_ms", type: "int", default: 0 })
  latencyMs!: number;

  @Column({ type: "varchar", length: 32, default: "SUCCESS" })
  status!: "SUCCESS" | "FAILED";

  @Column({ type: "jsonb", nullable: true })
  attributes!: Record<string, unknown> | null;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;
}

