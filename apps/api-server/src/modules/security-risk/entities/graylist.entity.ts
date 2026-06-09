import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";

@Entity("graylist")
@Index("idx_graylist_target", ["targetType", "targetValue"])
@Index("idx_graylist_active", ["enabled", "expiresAt"])
@Index("idx_graylist_tenant_created_at", ["tenantId", "createdAt"])
export class Graylist {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ name: "tenant_id", type: "uuid", nullable: true })
  tenantId!: string | null;

  @Column({ name: "target_type", type: "varchar", length: 32 })
  targetType!: "IP" | "DEVICE" | "USER" | "TENANT";

  @Column({ name: "target_value", type: "varchar", length: 256 })
  targetValue!: string;

  @Column({ type: "varchar", length: 512 })
  reason!: string;

  @Column({ name: "rate_limit_factor", type: "int", default: 4 })
  rateLimitFactor!: number;

  @Column({ name: "requires_approval", type: "boolean", default: true })
  requiresApproval!: boolean;

  @Column({ type: "boolean", default: true })
  enabled!: boolean;

  @Column({ name: "expires_at", type: "timestamptz", nullable: true })
  expiresAt!: Date | null;

  @Column({ name: "created_by", type: "varchar", length: 128 })
  createdBy!: string;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt!: Date;
}
