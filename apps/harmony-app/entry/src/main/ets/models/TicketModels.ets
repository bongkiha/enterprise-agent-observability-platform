// TicketStatus is intentionally aligned with the backend ticket state machine.
export type TicketStatus = 'OPEN' | 'ASSIGNED' | 'PROCESSING' | 'WAITING_REVIEW' | 'REJECTED' | 'ESCALATED' | 'CLOSED'

export interface SecurityTicket {
  id: string
  title: string
  description: string
  priority?: string
  severity: string
  status: TicketStatus
  ownerName: string
  assigneeId?: string
  createdAt: string
}

export interface TicketTransition {
  ticketId: string
  status: TicketStatus
  comment: string
  attachmentRefs: string[]
}
