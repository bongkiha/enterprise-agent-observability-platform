import { Column, CreateDateColumn, Entity, Index, PrimaryColumn } from "typeorm";

@Entity("chat_message")
@Index("idx_chat_message_conversation_created", ["conversationId", "createdAt"])
export class ChatMessage {
  @PrimaryColumn({ type: "varchar", length: 128 })
  id!: string;

  @Column({ name: "tenant_id", type: "uuid" })
  tenantId!: string;

  @Column({ name: "conversation_id", type: "uuid" })
  conversationId!: string;

  @Column({ name: "sender_id", type: "varchar", length: 128 })
  senderId!: string;

  @Column({ type: "varchar", length: 32, default: "TEXT" })
  type!: "TEXT" | "SYSTEM";

  @Column({ type: "text" })
  content!: string;

  @Column({ type: "jsonb", nullable: true })
  metadata!: Record<string, unknown> | null;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;
}
