import { AppDataSource } from "../../config/data-source";
import { SysMenu } from "./entities/sys-menu.entity";
import { SysPermission } from "./entities/sys-permission.entity";
import { SysRole } from "./entities/sys-role.entity";
import { SysRolePermission } from "./entities/sys-role-permission.entity";
import { SysUserRole } from "./entities/sys-user-role.entity";

// RBACRepository centralizes permission queries so API guards and admin pages share one truth.
export class RbacRepository {
  async findPermissionCodesByUser(tenantId: string, userId: string): Promise<string[]> {
    const rows = await AppDataSource.getRepository(SysPermission)
      .createQueryBuilder("permission")
      .innerJoin(SysRolePermission, "rolePermission", "rolePermission.permissionId = permission.id")
      .innerJoin(SysUserRole, "userRole", "userRole.roleId = rolePermission.roleId")
      .innerJoin(SysRole, "role", "role.id = userRole.roleId")
      .where("userRole.tenantId = :tenantId", { tenantId })
      .andWhere("rolePermission.tenantId = :tenantId", { tenantId })
      .andWhere("userRole.userId = :userId", { userId })
      .andWhere("role.status = :status", { status: "ACTIVE" })
      .select("permission.code", "code")
      .getRawMany<{ code: string }>();

    return rows.map((row) => row.code);
  }

  async findMenusByUser(tenantId: string, userId: string): Promise<SysMenu[]> {
    return AppDataSource.getRepository(SysMenu)
      .createQueryBuilder("menu")
      .innerJoin(SysPermission, "permission", "permission.resourceId = menu.id")
      .innerJoin(SysRolePermission, "rolePermission", "rolePermission.permissionId = permission.id")
      .innerJoin(SysUserRole, "userRole", "userRole.roleId = rolePermission.roleId")
      .where("userRole.tenantId = :tenantId", { tenantId })
      .andWhere("rolePermission.tenantId = :tenantId", { tenantId })
      .andWhere("userRole.userId = :userId", { userId })
      .andWhere("menu.visible = true")
      .orderBy("menu.sortOrder", "ASC")
      .getMany();
  }
}

