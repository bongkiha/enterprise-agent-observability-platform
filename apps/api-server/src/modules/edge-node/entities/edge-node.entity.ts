import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn
} from "typeorm";
import { EdgeNodeStatus } from "../enums/edge-node-status.enum";

@Entity("edge_node")
@Index("uk_edge_node_node_key", ["nodeKey"], { unique: true })
@Index("idx_edge_node_tenant_status", ["tenantId", "status"])
@Index("idx_edge_node_tenant_created_at", ["tenantId", "createdAt"])
@Index("idx_edge_node_last_heartbeat", ["status", "lastHeartbeatAt"])
export class EdgeNode {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ name: "tenant_id", type: "uuid", nullable: true })
  tenantId!: string | null;

  @Column({ name: "node_key", type: "varchar", length: 128 })
  nodeKey!: string;

  @Column({ name: "node_name", type: "varchar", length: 128 })
  nodeName!: string;

  @Column({ type: "varchar", length: 32, default: EdgeNodeStatus.REGISTERED })
  status!: EdgeNodeStatus;

  @Column({ type: "varchar", length: 64, nullable: true })
  version!: string | null;

  @Column({ type: "varchar", length: 128, nullable: true })
  region!: string | null;

  @Column({ name: "bind_code", type: "varchar", length: 64, nullable: true })
  bindCode!: string | null;

  @Column({ name: "last_ip", type: "varchar", length: 64, nullable: true })
  lastIp!: string | null;

  @Column({ name: "last_heartbeat_at", type: "timestamptz", nullable: true })
  lastHeartbeatAt!: Date | null;

  @Column({ name: "offline_detected_at", type: "timestamptz", nullable: true })
  offlineDetectedAt!: Date | null;

  @Column({ type: "jsonb", nullable: true })
  metadata!: Record<string, unknown> | null;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt!: Date;
}
