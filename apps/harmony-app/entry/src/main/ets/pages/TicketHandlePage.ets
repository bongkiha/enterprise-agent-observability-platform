import type { SecurityTicket } from '../models/TicketModels';
import { TicketItem } from '../components/TicketItem';

// TicketHandlePage lets mobile security staff claim, process and close risk tickets.
@Component
export struct TicketHandlePage {
  @State private tickets: SecurityTicket[] = [
    {
      id: 'ticket-9001',
      title: 'Graylist device approval required',
      description: 'A device fingerprint triggered graylist throttling and needs manual review.',
      status: 'OPEN',
      severity: 'critical',
      ownerName: 'security-ops',
      createdAt: '2026-05-29 09:40'
    }
  ];

  build() {
    Column({ space: 12 }) {
      ForEach(this.tickets, (ticket: SecurityTicket) => {
        TicketItem({ ticket });
      }, (ticket: SecurityTicket) => ticket.id);

      Button('Mark First Ticket In Progress')
        .width('100%')
        .onClick(() => {
          // State transitions should be validated by the ticket state machine on the API server.
          this.tickets[0].status = 'PROCESSING';
        });
    }
    .padding(16)
    .width('100%')
    .height('100%')
    .backgroundColor('#F8FAFC');
  }
}
