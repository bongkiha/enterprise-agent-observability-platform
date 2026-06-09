import { AppError } from "../../middlewares/error.middleware";
import { broadcastApprovalMessage } from "../../providers/websocket.provider";
import { writeAuditLog } from "../audit/audit.service";
import { ApprovalRepository } from "./approval.repository";
import { ApprovalStateMachine } from "./approval-state-machine";
import type { CreateApprovalTaskDto, CreateSecurityTicketDto, DecideApprovalDto, QueryApprovalDto, TransitionTicketDto } from "./dto/approval.dto";
import { ApprovalStatus } from "./enums/approval-status.enum";
import { SecurityTicketStatus } from "./enums/security-ticket-status.enum";

export class ApprovalService {
  constructor(
    private readonly repository = new ApprovalRepository(),
    private readonly stateMachine = new ApprovalStateMachine()
  ) {}

  async createApprovalTask(input: CreateApprovalTaskDto, context: { tenantId: string; userId: string; requestId: string }) {
    this.assertApprovalInput(input);
    const task = await this.repository.createApprovalTask({ ...input, tenantId: context.tenantId, applicantId: context.userId, requestId: context.requestId });
    await this.scheduleTimeout(task.tenantId, task.id, task.expiresAt.getTime() - Date.now());
    this.push(task.tenantId, task.approverId ?? undefined, task.id, task.status, task.title);
    this.audit(task.tenantId, context.userId, "APPROVAL_CREATE", task.id, context.requestId);
    return task;
  }

  async approveTask(tenantId: string, taskId: string, input: DecideApprovalDto, operatorId: string, requestId: string) {
    const task = await this.requireTask(tenantId, taskId);
    this.stateMachine.validateApproval(task.status, ApprovalStatus.APPROVED);
    const saved = await this.repository.transitionApproval({ tenantId, taskId, toStatus: ApprovalStatus.APPROVED, operatorId, comment: input.comment, requestId });
    this.push(tenantId, saved.applicantId, saved.id, saved.status, saved.title);
    this.audit(tenantId, operatorId, "APPROVAL_APPROVE", taskId, requestId);
    return saved;
  }

  async rejectTask(tenantId: string, taskId: string, input: DecideApprovalDto, operatorId: string, requestId: string) {
    const task = await this.requireTask(tenantId, taskId);
    this.stateMachine.validateApproval(task.status, ApprovalStatus.REJECTED);
    const saved = await this.repository.transitionApproval({ tenantId, taskId, toStatus: ApprovalStatus.REJECTED, operatorId, comment: input.comment, requestId });
    await this.createSecurityTicket({ sourceType: "APPROVAL", sourceId: saved.id, title: `Rejected approval: ${saved.title}`, priority: "P1", description: input.comment }, { tenantId, userId: operatorId, requestId });
    this.push(tenantId, saved.applicantId, saved.id, saved.status, saved.title);
    this.audit(tenantId, operatorId, "APPROVAL_REJECT", taskId, requestId);
    return saved;
  }

  async expireApproval(tenantId: string, taskId: string, requestId: string) {
    const task = await this.repository.findApprovalTask(tenantId, taskId);
    if (!task || task.status !== ApprovalStatus.PENDING || task.expiresAt > new Date()) {
      return { expired: false };
    }
    this.stateMachine.validateApproval(task.status, ApprovalStatus.EXPIRED);
    const saved = await this.repository.transitionApproval({ tenantId, taskId, toStatus: ApprovalStatus.EXPIRED, operatorId: "approval-timeout-worker", comment: "approval_timeout", requestId });
    await this.createSecurityTicket({ sourceType: "APPROVAL", sourceId: saved.id, title: `Approval timeout: ${saved.title}`, priority: "P1", description: "Approval task expired without decision" }, { tenantId, userId: "approval-timeout-worker", requestId });
    this.push(tenantId, saved.applicantId, saved.id, saved.status, saved.title);
    return { expired: true };
  }

  async queryApprovalTasks(tenantId: string, input: QueryApprovalDto) {
    const page = Math.max(1, Number(input.page ?? 1));
    const pageSize = Math.min(100, Math.max(1, Number(input.pageSize ?? 20)));
    return { ...(await this.repository.queryApprovalTasks({ tenantId, status: input.status, page, pageSize })), page, pageSize };
  }

  async getApprovalDetail(tenantId: string, taskId: string) {
    const task = await this.requireTask(tenantId, taskId);
    const records = await this.repository.getApprovalRecords(tenantId, taskId);
    return { task, records };
  }

  async createSecurityTicket(input: CreateSecurityTicketDto, context: { tenantId: string; userId: string; requestId: string }) {
    const ticket = await this.repository.createSecurityTicket({ ...input, tenantId: input.tenantId ?? context.tenantId, operatorId: context.userId, requestId: context.requestId });
    this.audit(ticket.tenantId, context.userId, "SECURITY_TICKET_CREATE", ticket.id, context.requestId);
    return ticket;
  }

  async createTicketFromRiskEvent(input: CreateSecurityTicketDto, context: { tenantId: string; userId: string; requestId: string }) {
    return this.createSecurityTicket({ ...input, sourceType: "RISK_HIT" }, context);
  }

  async querySecurityTickets(tenantId: string, input: QueryApprovalDto) {
    const page = Math.max(1, Number(input.page ?? 1));
    const pageSize = Math.min(100, Math.max(1, Number(input.pageSize ?? 20)));
    return { ...(await this.repository.querySecurityTickets({ tenantId, status: input.status, page, pageSize })), page, pageSize };
  }

  async getTicketDetail(tenantId: string, ticketId: string) {
    const ticket = await this.repository.findSecurityTicket(tenantId, ticketId);
    if (!ticket) throw new AppError("SECURITY_TICKET_NOT_FOUND", "Security ticket not found", 404);
    const logs = await this.repository.getTicketLogs(tenantId, ticketId);
    return { ticket, logs };
  }

  async transitionTicket(tenantId: string, ticketId: string, input: TransitionTicketDto, operatorId: string, requestId: string) {
    const ticket = await this.repository.findSecurityTicket(tenantId, ticketId);
    if (!ticket) throw new AppError("SECURITY_TICKET_NOT_FOUND", "Security ticket not found", 404);
    this.stateMachine.validateTicket(ticket.status, input.status as SecurityTicketStatus);
    const saved = await this.repository.transitionTicket({ tenantId, ticketId, operatorId, dto: input, requestId });
    this.audit(tenantId, operatorId, "SECURITY_TICKET_TRANSITION", ticketId, requestId);
    return saved;
  }

  private async requireTask(tenantId: string, taskId: string) {
    const task = await this.repository.findApprovalTask(tenantId, taskId);
    if (!task) throw new AppError("APPROVAL_NOT_FOUND", "Approval task not found", 404);
    return task;
  }

  private assertApprovalInput(input: CreateApprovalTaskDto): void {
    for (const field of ["title", "category", "resourceType", "resourceId"] as const) {
      if (!input[field]) throw new AppError("VALIDATION_ERROR", `${field} is required`, 400);
    }
  }

  private async scheduleTimeout(tenantId: string, taskId: string, delayMs: number): Promise<void> {
    const { scheduleApprovalTimeout } = await import("./approval-timeout.queue");
    await scheduleApprovalTimeout({ tenantId, taskId }, delayMs);
  }

  private push(tenantId: string, userId: string | undefined, approvalTaskId: string, status: string, title: string): void {
    broadcastApprovalMessage({ tenantId, userId, approvalTaskId, status, title });
  }

  private audit(tenantId: string, operatorId: string, action: string, resourceId: string, requestId: string): void {
    writeAuditLog({ tenantId, operatorId, action, resourceType: "approval_security_ticket", resourceId, requestId, result: "SUCCESS" });
  }
}

export const approvalService = new ApprovalService();
