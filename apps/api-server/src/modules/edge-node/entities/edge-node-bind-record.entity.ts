import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from "typeorm";

@Entity("edge_node_bind_record")
@Index("idx_edge_node_bind_record_node", ["nodeId"])
@Index("idx_edge_node_bind_record_tenant", ["tenantId", "createdAt"])
export class EdgeNodeBindRecord {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ name: "tenant_id", type: "uuid" })
  tenantId!: string;

  @Column({ name: "node_id", type: "uuid" })
  nodeId!: string;

  @Column({ name: "operator_id", type: "varchar", length: 128 })
  operatorId!: string;

  @Column({ type: "varchar", length: 32 })
  action!: "BIND" | "REBIND";

  @Column({ name: "bind_code", type: "varchar", length: 64, nullable: true })
  bindCode!: string | null;

  @Column({ name: "request_id", type: "varchar", length: 128 })
  requestId!: string;

  @Column({ type: "jsonb", nullable: true })
  metadata!: Record<string, unknown> | null;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;
}
