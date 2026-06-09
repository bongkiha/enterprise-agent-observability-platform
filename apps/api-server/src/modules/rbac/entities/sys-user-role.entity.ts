import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from "typeorm";

@Entity("sys_user_role")
@Index("uk_sys_user_role_tenant_user_role", ["tenantId", "userId", "roleId"], { unique: true })
@Index("idx_sys_user_role_user", ["tenantId", "userId"])
export class SysUserRole {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ name: "tenant_id", type: "uuid" })
  tenantId!: string;

  @Column({ name: "user_id", type: "uuid" })
  userId!: string;

  @Column({ name: "role_id", type: "uuid" })
  roleId!: string;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;
}

