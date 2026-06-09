import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";

@Entity("chat_member")
@Index("uk_chat_member_conversation_user", ["conversationId", "userId"], { unique: true })
@Index("idx_chat_member_user", ["tenantId", "userId"])
export class ChatMember {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ name: "tenant_id", type: "uuid" })
  tenantId!: string;

  @Column({ name: "conversation_id", type: "uuid" })
  conversationId!: string;

  @Column({ name: "user_id", type: "varchar", length: 128 })
  userId!: string;

  @Column({ type: "varchar", length: 32, default: "MEMBER" })
  role!: "OWNER" | "MEMBER";

  @Column({ name: "last_read_message_id", type: "varchar", length: 128, nullable: true })
  lastReadMessageId!: string | null;

  @Column({ name: "last_read_at", type: "timestamptz", nullable: true })
  lastReadAt!: Date | null;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt!: Date;
}
