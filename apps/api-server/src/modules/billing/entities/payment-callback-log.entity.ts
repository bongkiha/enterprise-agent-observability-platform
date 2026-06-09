import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from "typeorm";

@Entity("payment_callback_log")
@Index("uk_payment_callback_event", ["provider", "callbackEventId"], { unique: true })
@Index("idx_payment_callback_order", ["orderNo", "createdAt"])
export class PaymentCallbackLog {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ type: "varchar", length: 32 })
  provider!: string;

  @Column({ name: "callback_event_id", type: "varchar", length: 128 })
  callbackEventId!: string;

  @Column({ name: "order_no", type: "varchar", length: 64 })
  orderNo!: string;

  @Column({ name: "provider_payment_no", type: "varchar", length: 128, nullable: true })
  providerPaymentNo!: string | null;

  @Column({ name: "handled_result", type: "varchar", length: 32 })
  handledResult!: "PROCESSED" | "DUPLICATE" | "IGNORED" | "FAILED";

  @Column({ type: "jsonb" })
  payload!: Record<string, unknown>;

  @Column({ name: "request_id", type: "varchar", length: 128 })
  requestId!: string;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;
}
