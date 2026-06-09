import type { OfflineDraft } from '../models/OfflineDraftModels';
import { EmptyState } from '../components/EmptyState';
import { StatusBadge } from '../components/StatusBadge';

// OfflineDraftPage exposes locally cached actions that will be replayed when the network is healthy.
@Component
export struct OfflineDraftPage {
  @State private drafts: OfflineDraft[] = [
    {
      id: 'draft-1',
      bizType: 'approval',
      bizId: 'approval-1001',
      action: 'approve',
      payload: '{"remark":"approved from mobile"}',
      status: 'PENDING',
      updatedAt: '2026-05-29 12:10'
    }
  ];

  build() {
    Column({ space: 12 }) {
      if (this.drafts.length === 0) {
        EmptyState({ title: 'No offline drafts', description: 'Drafts are created when approval actions fail in weak network.' });
      } else {
        ForEach(this.drafts, (draft: OfflineDraft) => {
          Column({ space: 6 }) {
            Row() {
              Text(`${draft.bizType} / ${draft.bizId}`)
                .fontSize(16)
                .fontWeight(FontWeight.Medium)
                .fontColor('#101828')
                .layoutWeight(1);
              StatusBadge({ text: draft.status, level: draft.status === 'FAILED' ? 'danger' : 'warning' });
            }
            Text(`Action: ${draft.action}`).fontSize(13).fontColor('#667085');
            Text(`Updated: ${draft.updatedAt}`).fontSize(13).fontColor('#667085');
          }
          .width('100%')
          .padding(12)
          .backgroundColor('#FFFFFF')
          .borderRadius(8)
          .border({ width: 1, color: '#EAECF0' });
        }, (draft: OfflineDraft) => draft.id);
      }

      Button('Replay Pending Drafts')
        .width('100%')
        .onClick(() => {
          // Real implementation reads relationalStore records and retries through HttpClient with token refresh.
          this.drafts = this.drafts.map((draft: OfflineDraft) => ({ ...draft, status: 'SYNCED' }));
        });
    }
    .padding(16)
    .width('100%')
    .height('100%')
    .backgroundColor('#F8FAFC');
  }
}
