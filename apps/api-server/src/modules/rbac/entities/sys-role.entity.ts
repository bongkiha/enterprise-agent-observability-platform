import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn
} from "typeorm";

@Entity("sys_role")
@Index("uk_sys_role_tenant_code", ["tenantId", "code"], { unique: true })
@Index("idx_sys_role_tenant_status", ["tenantId", "status"])
export class SysRole {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ name: "tenant_id", type: "uuid" })
  tenantId!: string;

  @Column({ type: "varchar", length: 64 })
  code!: string;

  @Column({ type: "varchar", length: 128 })
  name!: string;

  @Column({ type: "varchar", length: 512, nullable: true })
  description!: string | null;

  @Column({ type: "varchar", length: 32, default: "ACTIVE" })
  status!: "ACTIVE" | "DISABLED";

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt!: Date;
}

