import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from "typeorm";
import { PermissionType } from "../enums/permission-type.enum";

@Entity("sys_permission")
@Index("uk_sys_permission_code", ["code"], { unique: true })
@Index("idx_sys_permission_type", ["type"])
export class SysPermission {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ type: "varchar", length: 128 })
  code!: string;

  @Column({ type: "varchar", length: 128 })
  name!: string;

  @Column({ type: "varchar", length: 32 })
  type!: PermissionType;

  @Column({ name: "resource_id", type: "uuid", nullable: true })
  resourceId!: string | null;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;
}

