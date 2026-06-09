import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn
} from "typeorm";
import { BillingOrderStatus } from "../enums/billing-order-status.enum";

@Entity("billing_order")
@Index("uk_billing_order_order_no", ["orderNo"], { unique: true })
@Index("idx_billing_order_tenant_status", ["tenantId", "status"])
@Index("idx_billing_order_tenant_created_at", ["tenantId", "createdAt"])
@Index("idx_billing_order_user_created_at", ["tenantId", "userId", "createdAt"])
@Index("idx_billing_order_timeout", ["status", "paymentTimeoutAt"])
export class BillingOrder {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ name: "order_no", type: "varchar", length: 64 })
  orderNo!: string;

  @Column({ name: "tenant_id", type: "uuid" })
  tenantId!: string;

  @Column({ name: "user_id", type: "varchar", length: 128 })
  userId!: string;

  @Column({ name: "activity_id", type: "uuid" })
  activityId!: string;

  @Column({ type: "varchar", length: 32, default: BillingOrderStatus.CREATED })
  status!: BillingOrderStatus;

  @Column({ type: "int" })
  quantity!: number;

  @Column({ name: "quota_amount", type: "int" })
  quotaAmount!: number;

  @Column({ name: "amount_cents", type: "int" })
  amountCents!: number;

  @Column({ type: "varchar", length: 16, default: "CNY" })
  currency!: string;

  @Column({ name: "payment_timeout_at", type: "timestamptz" })
  paymentTimeoutAt!: Date;

  @Column({ name: "paid_at", type: "timestamptz", nullable: true })
  paidAt!: Date | null;

  @Column({ name: "cancelled_at", type: "timestamptz", nullable: true })
  cancelledAt!: Date | null;

  @Column({ name: "provisioned_at", type: "timestamptz", nullable: true })
  provisionedAt!: Date | null;

  @Column({ name: "failure_reason", type: "varchar", length: 512, nullable: true })
  failureReason!: string | null;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt!: Date;
}
