export interface AuthTokenPair {
  accessToken: string;
  refreshToken: string;
}

export interface PermissionSubject {
  permissions: string[];
}

// Permission checks are kept shared so menu, button, and API SDK logic evaluate RBAC consistently.
export function hasPermission(subject: PermissionSubject, permission: string): boolean {
  return subject.permissions.includes(permission);
}

