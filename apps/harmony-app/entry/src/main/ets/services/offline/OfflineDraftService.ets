import type { OfflineDraft } from '../../models/OfflineDraftModels'

// OfflineDraftService is an in-memory skeleton; replace with relationalStore for production persistence.
export class OfflineDraftService {
  private readonly drafts: OfflineDraft[] = []

  list(): OfflineDraft[] {
    // updatedAt is stored as an ISO-like display string in this skeleton; lexical sort keeps newest first.
    return [...this.drafts].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  }

  save(draft: OfflineDraft): void {
    const index = this.drafts.findIndex(item => item.id === draft.id)
    if (index >= 0) {
      this.drafts[index] = draft
      return
    }
    this.drafts.push(draft)
  }

  pending(): OfflineDraft[] {
    return this.drafts.filter(item => item.status === 'PENDING_UPLOAD' || item.status === 'PENDING' || item.status === 'FAILED')
  }
}
