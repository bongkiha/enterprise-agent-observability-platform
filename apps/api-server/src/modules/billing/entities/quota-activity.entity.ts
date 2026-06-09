import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn
} from "typeorm";

@Entity("quota_activity")
@Index("idx_quota_activity_tenant_status", ["tenantId", "status"])
@Index("idx_quota_activity_tenant_created_at", ["tenantId", "createdAt"])
@Index("idx_quota_activity_time", ["startsAt", "endsAt"])
export class QuotaActivity {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ name: "tenant_id", type: "uuid" })
  tenantId!: string;

  @Column({ name: "package_code", type: "varchar", length: 64 })
  packageCode!: string;

  @Column({ name: "package_name", type: "varchar", length: 128 })
  packageName!: string;

  @Column({ name: "quota_amount", type: "int" })
  quotaAmount!: number;

  @Column({ name: "unit_price_cents", type: "int" })
  unitPriceCents!: number;

  @Column({ type: "varchar", length: 16, default: "CNY" })
  currency!: string;

  @Column({ name: "total_stock", type: "int" })
  totalStock!: number;

  @Column({ name: "available_stock", type: "int" })
  availableStock!: number;

  @Column({ type: "varchar", length: 32, default: "ONLINE" })
  status!: "DRAFT" | "ONLINE" | "OFFLINE";

  @Column({ name: "starts_at", type: "timestamptz" })
  startsAt!: Date;

  @Column({ name: "ends_at", type: "timestamptz" })
  endsAt!: Date;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt!: Date;
}
