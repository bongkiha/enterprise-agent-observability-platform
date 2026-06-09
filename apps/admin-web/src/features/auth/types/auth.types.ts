export interface AdminUser {
  id: string;
  tenantId: string;
  username: string;
  email?: string | null;
  phone?: string | null;
  status: string;
}

export interface LoginRequest {
  tenantId: string;
  identity: string;
  password: string;
}

export interface AuthResult {
  user: AdminUser;
  accessToken: string;
  refreshToken: string;
  permissions: string[];
}

