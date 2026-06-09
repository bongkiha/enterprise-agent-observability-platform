// EdgeNode is displayed when a bound edge agent reports mobile-visible health.
export interface EdgeNode {
  id: string
  name: string
  status: string
  lastSeenAt?: string
}

export interface BindDeviceCommand {
  qrPayload: string
  location?: string
}

// DeviceBinding tracks a QR scan and bind workflow before the command reaches the API.
export interface DeviceBinding {
  deviceCode: string
  tenantId: string
  bindStatus: 'IDLE' | 'SCANNED' | 'BOUND' | 'FAILED'
}
