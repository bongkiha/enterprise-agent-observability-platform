import { Router, type Router as ExpressRouter } from "express";
import { authMiddleware } from "../auth/guards/auth.middleware";
import {
  createDirectConversation,
  createGroupConversation,
  getOrCreateSecurityTicketConversation,
  markRead,
  queryConversations,
  queryMessages,
  sendMessage
} from "./chat.controller";

export const chatRouter: ExpressRouter = Router();

chatRouter.use(authMiddleware);
chatRouter.get("/conversations", queryConversations);
chatRouter.post("/conversations/direct", createDirectConversation);
chatRouter.post("/conversations/group", createGroupConversation);
chatRouter.post("/security-tickets/:ticketId/conversation", getOrCreateSecurityTicketConversation);
chatRouter.get("/conversations/:conversationId/messages", queryMessages);
chatRouter.post("/conversations/:conversationId/messages", sendMessage);
chatRouter.post("/conversations/:conversationId/read", markRead);
