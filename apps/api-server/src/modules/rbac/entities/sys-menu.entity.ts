import { Column, Entity, Index, PrimaryGeneratedColumn } from "typeorm";

@Entity("sys_menu")
@Index("idx_sys_menu_parent_sort", ["parentId", "sortOrder"])
@Index("uk_sys_menu_code", ["code"], { unique: true })
export class SysMenu {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ name: "parent_id", type: "uuid", nullable: true })
  parentId!: string | null;

  @Column({ type: "varchar", length: 128 })
  code!: string;

  @Column({ type: "varchar", length: 128 })
  name!: string;

  @Column({ name: "route_path", type: "varchar", length: 255 })
  routePath!: string;

  @Column({ name: "component_key", type: "varchar", length: 128 })
  componentKey!: string;

  @Column({ name: "sort_order", type: "int", default: 0 })
  sortOrder!: number;

  @Column({ type: "boolean", default: true })
  visible!: boolean;
}

