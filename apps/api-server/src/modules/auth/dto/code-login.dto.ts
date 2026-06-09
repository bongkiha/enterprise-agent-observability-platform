export interface SendCodeDto {
  tenantId: string;
  target: string;
}

export interface CodeLoginDto {
  tenantId: string;
  target: string;
  code: string;
  deviceFingerprint?: string;
}

