export interface PasswordLoginDto {
  tenantId: string;
  identity: string;
  password: string;
  deviceFingerprint?: string;
}

