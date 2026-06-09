import { Router, type Router as ExpressRouter } from "express";
import { authMiddleware } from "../auth/guards/auth.middleware";
import {
  approveTask,
  createApprovalTask,
  createSecurityTicket,
  createTicketFromRiskEvent,
  getApprovalDetail,
  getTicketDetail,
  queryApprovalTasks,
  querySecurityTickets,
  rejectTask,
  transitionTicket
} from "./approval.controller";

export const approvalRouter: ExpressRouter = Router();

approvalRouter.use(authMiddleware);
approvalRouter.get("/tasks", queryApprovalTasks);
approvalRouter.post("/tasks", createApprovalTask);
approvalRouter.get("/tasks/:id", getApprovalDetail);
approvalRouter.post("/tasks/:id/approve", approveTask);
approvalRouter.post("/tasks/:id/reject", rejectTask);
approvalRouter.get("/security-tickets", querySecurityTickets);
approvalRouter.post("/security-tickets", createSecurityTicket);
approvalRouter.post("/security-tickets/from-risk-event", createTicketFromRiskEvent);
approvalRouter.get("/security-tickets/:id", getTicketDetail);
approvalRouter.post("/security-tickets/:id/transition", transitionTicket);
