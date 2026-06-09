import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from "typeorm";
import { ToolCallRiskLevel } from "../enums/tool-call-risk-level.enum";
import { ToolCallStatus } from "../enums/tool-call-status.enum";

@Entity("agent_tool_call")
@Index("idx_agent_tool_call_tenant_agent_created_at", ["tenantId", "agentId", "createdAt"])
@Index("idx_agent_tool_call_tenant_task_created_at", ["tenantId", "taskId", "createdAt"])
@Index("idx_agent_tool_call_tenant_risk_created_at", ["tenantId", "riskLevel", "createdAt"])
@Index("idx_agent_tool_call_trace", ["traceId"])
@Index("idx_agent_tool_call_tool_name", ["tenantId", "toolName"])
export class AgentToolCall {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ name: "tenant_id", type: "uuid" })
  tenantId!: string;

  @Column({ name: "agent_id", type: "varchar", length: 128 })
  agentId!: string;

  @Column({ name: "task_id", type: "uuid" })
  taskId!: string;

  @Column({ name: "trace_id", type: "varchar", length: 128 })
  traceId!: string;

  @Column({ name: "span_id", type: "varchar", length: 128, nullable: true })
  spanId!: string | null;

  @Column({ name: "tool_name", type: "varchar", length: 128 })
  toolName!: string;

  @Column({ name: "input_digest", type: "varchar", length: 128 })
  inputDigest!: string;

  @Column({ name: "output_digest", type: "varchar", length: 128, nullable: true })
  outputDigest!: string | null;

  @Column({ name: "latency_ms", type: "int", default: 0 })
  latencyMs!: number;

  @Column({ type: "varchar", length: 32 })
  status!: ToolCallStatus;

  @Column({ name: "risk_level", type: "varchar", length: 32 })
  riskLevel!: ToolCallRiskLevel;

  @Column({ name: "sensitive_data_hit", type: "boolean", default: false })
  sensitiveDataHit!: boolean;

  @Column({ name: "operator_id", type: "varchar", length: 128 })
  operatorId!: string;

  @Column({ name: "risk_reason", type: "varchar", length: 512, nullable: true })
  riskReason!: string | null;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;
}

