import { RbacRepository } from "./rbac.repository";

// RBAC service evaluates permissions for backend guards and frontend permission rendering.
export class RbacService {
  constructor(private readonly repository = new RbacRepository()) {}

  async getPermissionCodes(tenantId: string, userId: string): Promise<string[]> {
    return this.repository.findPermissionCodesByUser(tenantId, userId);
  }

  async hasPermission(tenantId: string, userId: string, permissionCode: string): Promise<boolean> {
    const codes = await this.getPermissionCodes(tenantId, userId);
    return codes.includes(permissionCode);
  }

  async getMenus(tenantId: string, userId: string) {
    return this.repository.findMenusByUser(tenantId, userId);
  }
}

export const rbacService = new RbacService();

