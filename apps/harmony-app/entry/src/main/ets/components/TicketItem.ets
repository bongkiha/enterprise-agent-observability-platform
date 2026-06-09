import type { SecurityTicket } from '../models/TicketModels';
import { StatusBadge } from './StatusBadge';

// TicketItem summarizes a security ticket that can be handled by mobile approvers.
@Component
export struct TicketItem {
  @Prop ticket: SecurityTicket;

  build() {
    Column({ space: 8 }) {
      Row() {
        Text(this.ticket.title)
          .fontSize(16)
          .fontWeight(FontWeight.Medium)
          .fontColor('#101828')
          .layoutWeight(1)
          .maxLines(1)
          .textOverflow({ overflow: TextOverflow.Ellipsis });
        StatusBadge({ text: this.ticket.status, level: this.ticket.severity === 'critical' ? 'danger' : 'warning' });
      }
      Text(this.ticket.ownerName)
        .fontSize(13)
        .fontColor('#667085');
      Text(this.ticket.description)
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
