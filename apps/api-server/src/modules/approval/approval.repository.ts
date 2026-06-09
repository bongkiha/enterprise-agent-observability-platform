import { AppDataSource } from "../../config/data-source";
import { AppError } from "../../middlewares/error.middleware";
import type { CreateApprovalTaskDto, CreateSecurityTicketDto, TransitionTicketDto } from "./dto/approval.dto";
import { ApprovalRecord } from "./entities/approval-record.entity";
import { ApprovalTask } from "./entities/approval-task.entity";
import { SecurityTicketLog } from "./entities/security-ticket-log.entity";
import { SecurityTicket } from "./entities/security-ticket.entity";
import { ApprovalStatus } from "./enums/approval-status.enum";
import { SecurityTicketStatus } from "./enums/security-ticket-status.enum";

export class ApprovalRepository {
  async createApprovalTask(input: CreateApprovalTaskDto & { tenantId: string; applicantId: string; requestId: string }): Promise<ApprovalTask> {
    return AppDataSource.transaction(async (manager) => {
      const repo = manager.getRepository(ApprovalTask);
      const task = await repo.save(repo.create({
        tenantId: input.tenantId,
        applicantId: input.applicantId,
        approverId: input.approverId ?? null,
        title: input.title,
        category: input.category,
        riskLevel: input.riskLevel ?? "HIGH",
        resourceType: input.resourceType,
        resourceId: input.resourceId,
        payload: input.payload ?? null,
        expiresAt: new Date(Date.now() + (input.timeoutMinutes ?? 30) * 60 * 1000),
        status: ApprovalStatus.PENDING
      }));
      await manager.getRepository(ApprovalRecord).save(manager.getRepository(ApprovalRecord).create({
        tenantId: task.tenantId,
        taskId: task.id,
        fromStatus: null,
        toStatus: ApprovalStatus.PENDING,
        operatorId: input.applicantId,
        comment: "approval_created",
        requestId: input.requestId
      }));
      return task;
    });
  }

  async findApprovalTask(tenantId: string, id: string): Promise<ApprovalTask | null> {
    return AppDataSource.getRepository(ApprovalTask).findOne({ where: { tenantId, id } });
  }

  async transitionApproval(input: { tenantId: string; taskId: string; toStatus: ApprovalStatus; operatorId: string; comment?: string; requestId: string }): Promise<ApprovalTask> {
    return AppDataSource.transaction(async (manager) => {
      const repo = manager.getRepository(ApprovalTask);
      const task = await repo.findOne({ where: { tenantId: input.tenantId, id: input.taskId } });
      if (!task) throw new AppError("APPROVAL_NOT_FOUND", "Approval task not found", 404);
      const fromStatus = task.status;
      task.status = input.toStatus;
      task.decidedAt = [ApprovalStatus.APPROVED, ApprovalStatus.REJECTED, ApprovalStatus.EXPIRED, ApprovalStatus.CANCELLED].includes(input.toStatus) ? new Date() : task.decidedAt;
      const saved = await repo.save(task);
      await manager.getRepository(ApprovalRecord).save(manager.getRepository(ApprovalRecord).create({
        tenantId: task.tenantId,
        taskId: task.id,
        fromStatus,
        toStatus: input.toStatus,
        operatorId: input.operatorId,
        comment: input.comment ?? null,
        requestId: input.requestId
      }));
      return saved;
    });
  }

  async queryApprovalTasks(input: { tenantId: string; status?: string; page: number; pageSize: number }) {
    const qb = AppDataSource.getRepository(ApprovalTask).createQueryBuilder("task")
      .where("task.tenantId = :tenantId", { tenantId: input.tenantId })
      .orderBy("task.createdAt", "DESC")
      .skip((input.page - 1) * input.pageSize)
      .take(input.pageSize);
    if (input.status) qb.andWhere("task.status = :status", { status: input.status });
    const [items, total] = await qb.getManyAndCount();
    return { items, total };
  }

  async getApprovalRecords(tenantId: string, taskId: string): Promise<ApprovalRecord[]> {
    return AppDataSource.getRepository(ApprovalRecord).find({ where: { tenantId, taskId }, order: { createdAt: "ASC" } });
  }

  async createSecurityTicket(input: CreateSecurityTicketDto & { tenantId: string; operatorId: string; requestId: string }): Promise<SecurityTicket> {
    return AppDataSource.transaction(async (manager) => {
      const repo = manager.getRepository(SecurityTicket);
      const ticket = await repo.save(repo.create({
        tenantId: input.tenantId,
        sourceType: input.sourceType,
        sourceId: input.sourceId,
        title: input.title,
        priority: input.priority ?? "P2",
        assigneeId: input.assigneeId ?? null,
        description: input.description ?? null,
        metadata: input.metadata ?? null,
        status: SecurityTicketStatus.OPEN
      }));
      await manager.getRepository(SecurityTicketLog).save(manager.getRepository(SecurityTicketLog).create({
        tenantId: ticket.tenantId,
        ticketId: ticket.id,
        fromStatus: null,
        toStatus: SecurityTicketStatus.OPEN,
        operatorId: input.operatorId,
        comment: "ticket_created",
        requestId: input.requestId
      }));
      return ticket;
    });
  }

  async transitionTicket(input: { tenantId: string; ticketId: string; operatorId: string; dto: TransitionTicketDto; requestId: string }): Promise<SecurityTicket> {
    return AppDataSource.transaction(async (manager) => {
      const repo = manager.getRepository(SecurityTicket);
      const ticket = await repo.findOne({ where: { tenantId: input.tenantId, id: input.ticketId } });
      if (!ticket) throw new AppError("SECURITY_TICKET_NOT_FOUND", "Security ticket not found", 404);
      const fromStatus = ticket.status;
      ticket.status = input.dto.status as SecurityTicketStatus;
      ticket.assigneeId = input.dto.assigneeId ?? ticket.assigneeId;
      const saved = await repo.save(ticket);
      await manager.getRepository(SecurityTicketLog).save(manager.getRepository(SecurityTicketLog).create({
        tenantId: ticket.tenantId,
        ticketId: ticket.id,
        fromStatus,
        toStatus: ticket.status,
        operatorId: input.operatorId,
        comment: input.dto.comment ?? null,
        requestId: input.requestId
      }));
      return saved;
    });
  }

  async querySecurityTickets(input: { tenantId: string; status?: string; page: number; pageSize: number }) {
    const qb = AppDataSource.getRepository(SecurityTicket).createQueryBuilder("ticket")
      .where("ticket.tenantId = :tenantId", { tenantId: input.tenantId })
      .orderBy("ticket.createdAt", "DESC")
      .skip((input.page - 1) * input.pageSize)
      .take(input.pageSize);
    if (input.status) qb.andWhere("ticket.status = :status", { status: input.status });
    const [items, total] = await qb.getManyAndCount();
    return { items, total };
  }

  async findSecurityTicket(tenantId: string, id: string): Promise<SecurityTicket | null> {
    return AppDataSource.getRepository(SecurityTicket).findOne({ where: { tenantId, id } });
  }

  async getTicketLogs(tenantId: string, ticketId: string): Promise<SecurityTicketLog[]> {
    return AppDataSource.getRepository(SecurityTicketLog).find({ where: { tenantId, ticketId }, order: { createdAt: "ASC" } });
  }
}
