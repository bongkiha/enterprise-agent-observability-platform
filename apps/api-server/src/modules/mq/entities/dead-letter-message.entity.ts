import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from "typeorm";

@Entity("dead_letter_message")
@Index("idx_dead_letter_message_queue_status", ["queueName", "status"])
@Index("idx_dead_letter_message_created_at", ["createdAt"])
@Index("idx_dead_letter_message_message_id", ["messageId"])
export class DeadLetterMessage {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ name: "queue_name", type: "varchar", length: 128 })
  queueName!: string;

  @Column({ name: "routing_key", type: "varchar", length: 128 })
  routingKey!: string;

  @Column({ name: "message_id", type: "varchar", length: 128, nullable: true })
  messageId!: string | null;

  @Column({ type: "jsonb" })
  payload!: Record<string, unknown>;

  @Column({ name: "failure_reason", type: "text" })
  failureReason!: string;

  @Column({ name: "retry_count", type: "int", default: 0 })
  retryCount!: number;

  @Column({ type: "varchar", length: 32, default: "PENDING_REQUEUE" })
  status!: "PENDING_REQUEUE" | "REQUEUED" | "DISCARDED";

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;
}

