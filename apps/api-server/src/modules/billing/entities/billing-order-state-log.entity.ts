import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from "typeorm";
import { BillingOrderStatus } from "../enums/billing-order-status.enum";

@Entity("billing_order_state_log")
@Index("idx_billing_order_state_log_order_created_at", ["orderId", "createdAt"])
@Index("idx_billing_order_state_log_tenant_created_at", ["tenantId", "createdAt"])
export class BillingOrderStateLog {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ name: "tenant_id", type: "uuid" })
  tenantId!: string;

  @Column({ name: "order_id", type: "uuid" })
  orderId!: string;

  @Column({ name: "from_status", type: "varchar", length: 32, nullable: true })
  fromStatus!: BillingOrderStatus | null;

  @Column({ name: "to_status", type: "varchar", length: 32 })
  toStatus!: BillingOrderStatus;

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
