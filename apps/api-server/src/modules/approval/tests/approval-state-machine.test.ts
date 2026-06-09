import { ApprovalStateMachine } from "../approval-state-machine";
import { ApprovalStatus } from "../enums/approval-status.enum";
import { SecurityTicketStatus } from "../enums/security-ticket-status.enum";

describe("ApprovalStateMachine", () => {
  it("allows pending approval to approve or reject", () => {
    const machine = new ApprovalStateMachine();
    expect(() => machine.validateApproval(ApprovalStatus.PENDING, ApprovalStatus.APPROVED)).not.toThrow();
    expect(() => machine.validateApproval(ApprovalStatus.PENDING, ApprovalStatus.REJECTED)).not.toThrow();
  });

  it("rejects terminal approval transitions", () => {
    const machine = new ApprovalStateMachine();
    expect(() => machine.validateApproval(ApprovalStatus.APPROVED, ApprovalStatus.REJECTED)).toThrow(
      expect.objectContaining({ code: "APPROVAL_INVALID_TRANSITION" })
    );
  });

  it("validates security ticket workflow", () => {
    const machine = new ApprovalStateMachine();
    expect(() => machine.validateTicket(SecurityTicketStatus.OPEN, SecurityTicketStatus.ASSIGNED)).not.toThrow();
    expect(() => machine.validateTicket(SecurityTicketStatus.CLOSED, SecurityTicketStatus.PROCESSING)).toThrow(
      expect.objectContaining({ code: "TICKET_INVALID_TRANSITION" })
    );
  });
});
