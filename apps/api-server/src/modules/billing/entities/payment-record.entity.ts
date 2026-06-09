import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn
} from "typeorm";
import { PaymentStatus } from "../enums/payment-status.enum";

@Entity("payment_record")
@Index("idx_payment_record_order", ["orderId"])
@Index("uk_payment_record_provider_no", ["provider", "providerPaymentNo"], { unique: true })
@Index("idx_payment_record_tenant_status", ["tenantId", "status"])
@Index("idx_payment_record_tenant_created_at", ["tenantId", "createdAt"])
export class PaymentRecord {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ name: "tenant_id", type: "uuid" })
  tenantId!: string;

  @Column({ name: "order_id", type: "uuid" })
  orderId!: string;

  @Column({ type: "varchar", length: 32 })
  provider!: string;

  @Column({ name: "provider_payment_no", type: "varchar", length: 128 })
  providerPaymentNo!: string;

  @Column({ type: "varchar", length: 32, default: PaymentStatus.INITIATED })
  status!: PaymentStatus;

  @Column({ name: "amount_cents", type: "int" })
  amountCents!: number;

  @Column({ type: "varchar", length: 16, default: "CNY" })
  currency!: string;

  @Column({ name: "paid_at", type: "timestamptz", nullable: true })
  paidAt!: Date | null;

  @Column({ type: "jsonb", nullable: true })
  metadata!: Record<string, unknown> | null;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt!: Date;
}
