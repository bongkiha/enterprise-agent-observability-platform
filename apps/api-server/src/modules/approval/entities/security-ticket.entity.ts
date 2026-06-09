import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn, UpdateDateColumn } from "typeorm";
import { SecurityTicketStatus } from "../enums/security-ticket-status.enum";

@Entity("security_ticket")
@Index("idx_security_ticket_tenant_status", ["tenantId", "status"])
@Index("idx_security_ticket_tenant_created_at", ["tenantId", "createdAt"])
@Index("idx_security_ticket_assignee_status", ["assigneeId", "status"])
export class SecurityTicket {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ name: "tenant_id", type: "uuid" })
  tenantId!: string;

  @Column({ name: "source_type", type: "varchar", length: 64 })
  sourceType!: "RISK_HIT" | "APPROVAL" | "MANUAL";

  @Column({ name: "source_id", type: "varchar", length: 128 })
  sourceId!: string;

  @Column({ type: "varchar", length: 128 })
  title!: string;

  @Column({ type: "varchar", length: 16, default: "P2" })
  priority!: "P0" | "P1" | "P2" | "P3";

  @Column({ type: "varchar", length: 32, default: SecurityTicketStatus.OPEN })
  status!: SecurityTicketStatus;

  @Column({ name: "assignee_id", type: "varchar", length: 128, nullable: true })
  assigneeId!: string | null;

  @Column({ type: "varchar", length: 512, nullable: true })
  description!: string | null;

  @Column({ type: "jsonb", nullable: true })
  metadata!: Record<string, unknown> | null;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt!: Date;
}
