import type { ApprovalTask } from '../models/ApprovalModels';
import { StatusBadge } from './StatusBadge';

// ApprovalTaskItem is used by list pages to keep approval cards consistent across phone and tablet.
@Component
export struct ApprovalTaskItem {
  @Prop task: ApprovalTask;

  build() {
    Column({ space: 8 }) {
      Row() {
        Text(this.task.title)
          .fontSize(16)
          .fontWeight(FontWeight.Medium)
          .fontColor('#101828')
          .layoutWeight(1)
          .maxLines(1)
          .textOverflow({ overflow: TextOverflow.Ellipsis });
        StatusBadge({ text: this.task.status, level: this.task.riskLevel === 'high' ? 'danger' : 'warning' });
      }
      Row({ space: 8 }) {
        Text(this.task.category).fontSize(13).fontColor('#667085');
        Text(this.task.createdAt).fontSize(13).fontColor('#667085');
      }
      Text(this.task.summary)
        .fontSize(14)
        .fontColor('#475467')
        .maxLines(2)
        .textOverflow({ overflow: TextOverflow.Ellipsis });
    }
    .width('100%')
    .padding(12)
    .backgroundColor('#FFFFFF')
    .borderRadius(8)
    .border({ width: 1, color: '#EAECF0' });
  }
}
