// OfflineDraftStatus covers local drafts and replay state for weak-network approval actions.
export type OfflineDraftStatus = 'DRAFT' | 'PENDING_UPLOAD' | 'UPLOADING' | 'UPLOADED' | 'PENDING' | 'SYNCED' | 'FAILED'

export interface OfflineDraft {
  id: string
  localId?: string
  serverId?: string
  bizType: string
  bizId: string
  businessType?: string
  action: string
  payload: string
  attachmentRefs?: string[]
  retryCount?: number
  status: OfflineDraftStatus
  lastError?: string
  createdAt?: number
  updatedAt: string
}
