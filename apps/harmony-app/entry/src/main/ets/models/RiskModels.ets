// RiskEvent is the compact list model used by mobile risk inboxes.
export interface RiskEvent {
  id: string
  title: string
  riskLevel: string
  source: string
  description: string
  createdAt: string
}

// RiskEventDetail contains the forensic context needed before manual handling.
export interface RiskEventDetail {
  id: string
  riskType: string
  riskLevel: string
  sourceIp: string
  deviceId: string
  subject: string
  description: string
  happenedAt: string
}
