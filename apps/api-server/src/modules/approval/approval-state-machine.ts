import { AppError } from "../../middlewares/error.middleware";
import { ApprovalStatus } from "./enums/approval-status.enum";
import { SecurityTicketStatus } from "./enums/security-ticket-status.enum";

const approvalTransitions: Record<ApprovalStatus, ApprovalStatus[]> = {
  [ApprovalStatus.PENDING]: [ApprovalStatus.APPROVED, ApprovalStatus.REJECTED, ApprovalStatus.EXPIRED, ApprovalStatus.CANCELLED],
  [ApprovalStatus.APPROVED]: [],
  [ApprovalStatus.REJECTED]: [],
  [ApprovalStatus.EXPIRED]: [],
  [ApprovalStatus.CANCELLED]: []
};

const ticketTransitions: Record<SecurityTicketStatus, SecurityTicketStatus[]> = {
  [SecurityTicketStatus.OPEN]: [SecurityTicketStatus.ASSIGNED, SecurityTicketStatus.PROCESSING, SecurityTicketStatus.ESCALATED, SecurityTicketStatus.CLOSED],
  [SecurityTicketStatus.ASSIGNED]: [SecurityTicketStatus.PROCESSING, SecurityTicketStatus.ESCALATED, SecurityTicketStatus.CLOSED],
  [SecurityTicketStatus.PROCESSING]: [SecurityTicketStatus.WAITING_REVIEW, SecurityTicketStatus.ESCALATED, SecurityTicketStatus.CLOSED],
  [SecurityTicketStatus.WAITING_REVIEW]: [SecurityTicketStatus.CLOSED, SecurityTicketStatus.REJECTED, SecurityTicketStatus.PROCESSING],
  [SecurityTicketStatus.REJECTED]: [SecurityTicketStatus.PROCESSING, SecurityTicketStatus.ESCALATED],
  [SecurityTicketStatus.ESCALATED]: [SecurityTicketStatus.PROCESSING, SecurityTicketStatus.CLOSED],
  [SecurityTicketStatus.CLOSED]: []
};

export class ApprovalStateMachine {
  validateApproval(from: ApprovalStatus, to: ApprovalStatus): void {
    if (!approvalTransitions[from].includes(to)) {
      throw new AppError("APPROVAL_INVALID_TRANSITION", `Cannot transition approval from ${from} to ${to}`, 409);
    }
  }

  validateTicket(from: SecurityTicketStatus, to: SecurityTicketStatus): void {
    if (!ticketTransitions[from].includes(to)) {
      throw new AppError("TICKET_INVALID_TRANSITION", `Cannot transition ticket from ${from} to ${to}`, 409);
    }
  }
}
