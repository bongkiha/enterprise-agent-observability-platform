// ApprovalStatus mirrors the API-side approval state machine visible to mobile approvers.
export type ApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'EXPIRED'

export interface ApprovalTask {
  id: string
  title: string
  summary: string
  category: string
  riskLevel: string
  status: ApprovalStatus
  applicantName: string
  createdAt: string
  expiresAt?: string
}

export interface ApprovalDecision {
  taskId: string
  approved: boolean
  comment: string
  attachmentRefs: string[]
}
