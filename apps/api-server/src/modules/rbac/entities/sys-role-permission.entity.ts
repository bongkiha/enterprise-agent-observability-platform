import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from "typeorm";

@Entity("sys_role_permission")
@Index("uk_sys_role_permission_tenant_role_permission", ["tenantId", "roleId", "permissionId"], {
  unique: true
})
@Index("idx_sys_role_permission_role", ["tenantId", "roleId"])
export class SysRolePermission {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ name: "tenant_id", type: "uuid" })
  tenantId!: string;

  @Column({ name: "role_id", type: "uuid" })
  roleId!: string;

  @Column({ name: "permission_id", type: "uuid" })
  permissionId!: string;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;
}

