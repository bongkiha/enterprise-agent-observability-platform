import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from "typeorm";
import { SecurityTicketStatus } from "../enums/security-ticket-status.enum";

@Entity("security_ticket_log")
@Index("idx_security_ticket_log_ticket_created", ["ticketId", "createdAt"])
export class SecurityTicketLog {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ name: "tenant_id", type: "uuid" })
  tenantId!: string;

  @Column({ name: "ticket_id", type: "uuid" })
  ticketId!: string;

  @Column({ name: "from_status", type: "varchar", length: 32, nullable: true })
  fromStatus!: SecurityTicketStatus | null;

  @Column({ name: "to_status", type: "varchar", length: 32 })
  toStatus!: SecurityTicketStatus;

  @Column({ name: "operator_id", type: "varchar", length: 128 })
  operatorId!: string;

  @Column({ type: "varchar", length: 512, nullable: true })
  comment!: string | null;

  @Column({ name: "request_id", type: "varchar", length: 128 })
  requestId!: string;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;
}
