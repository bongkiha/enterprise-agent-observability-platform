export interface ConfirmQrLoginDto {
  sessionId: string;
  userId: string;
  tenantId: string;
  deviceFingerprint?: string;
}

