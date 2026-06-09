import type { Response } from "express";
import { sendSuccess } from "../../middlewares/response.middleware";
import { requireAuthContext, type RequestWithAuth } from "../auth/guards/auth.middleware";
import { chatService } from "./chat.service";

function context(req: RequestWithAuth, res: Response) {
  const auth = requireAuthContext(req);
  return { tenantId: auth.tenantId, userId: auth.userId, requestId: String(res.locals.requestId) };
}

export async function createDirectConversation(req: RequestWithAuth, res: Response) {
  sendSuccess(res, await chatService.createDirectConversation(req.body, context(req, res)));
}

export async function createGroupConversation(req: RequestWithAuth, res: Response) {
  sendSuccess(res, await chatService.createGroupConversation(req.body, context(req, res)));
}

export async function getOrCreateSecurityTicketConversation(req: RequestWithAuth, res: Response) {
  sendSuccess(res, await chatService.getOrCreateSecurityTicketConversation(String(req.params.ticketId), context(req, res)));
}

export async function queryConversations(req: RequestWithAuth, res: Response) {
  const auth = requireAuthContext(req);
  sendSuccess(res, await chatService.queryConversations({ tenantId: auth.tenantId, userId: auth.userId }));
}

export async function queryMessages(req: RequestWithAuth, res: Response) {
  const auth = requireAuthContext(req);
  sendSuccess(res, await chatService.queryMessages(String(req.params.conversationId), { tenantId: auth.tenantId, userId: auth.userId }));
}

export async function sendMessage(req: RequestWithAuth, res: Response) {
  sendSuccess(res, await chatService.sendMessage(String(req.params.conversationId), req.body, context(req, res)));
}

export async function markRead(req: RequestWithAuth, res: Response) {
  sendSuccess(res, await chatService.markRead(String(req.params.conversationId), req.body, context(req, res)));
}
