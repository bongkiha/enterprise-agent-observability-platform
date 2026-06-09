import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";

@Entity("chat_conversation")
@Index("idx_chat_conversation_tenant_scene", ["tenantId", "sceneType", "sceneId"])
@Index("idx_chat_conversation_updated", ["tenantId", "updatedAt"])
export class ChatConversation {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ name: "tenant_id", type: "uuid" })
  tenantId!: string;

  @Column({ type: "varchar", length: 32 })
  type!: "DIRECT" | "GROUP";

  @Column({ type: "varchar", length: 128 })
  title!: string;

  @Column({ name: "scene_type", type: "varchar", length: 64, nullable: true })
  sceneType!: "SECURITY_TICKET" | "RISK_EVENT" | "MANUAL" | null;

  @Column({ name: "scene_id", type: "varchar", length: 128, nullable: true })
  sceneId!: string | null;

  @Column({ name: "created_by", type: "varchar", length: 128 })
  createdBy!: string;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt!: Date;
}
