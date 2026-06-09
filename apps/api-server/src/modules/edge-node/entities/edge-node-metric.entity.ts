import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from "typeorm";

@Entity("edge_node_metric")
@Index("idx_edge_node_metric_node_time", ["nodeId", "reportedAt"])
@Index("idx_edge_node_metric_tenant_time", ["tenantId", "reportedAt"])
export class EdgeNodeMetric {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ name: "tenant_id", type: "uuid" })
  tenantId!: string;

  @Column({ name: "node_id", type: "uuid" })
  nodeId!: string;

  @Column({ name: "cpu_usage", type: "numeric", precision: 8, scale: 4 })
  cpuUsage!: string;

  @Column({ name: "memory_usage", type: "numeric", precision: 8, scale: 4 })
  memoryUsage!: string;

  @Column({ name: "network_status", type: "varchar", length: 32 })
  networkStatus!: "GOOD" | "DEGRADED" | "OFFLINE";

  @Column({ name: "latency_ms", type: "int", nullable: true })
  latencyMs!: number | null;

  @Column({ type: "jsonb", nullable: true })
  metadata!: Record<string, unknown> | null;

  @Column({ name: "reported_at", type: "timestamptz" })
  reportedAt!: Date;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;
}
