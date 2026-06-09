import { randomUUID } from "node:crypto";
import { AppError } from "../../middlewares/error.middleware";
import { broadcastChatMessage } from "../../providers/websocket.provider";
import { writeAuditLog } from "../audit/audit.service";
import { ChatMqPublisher } from "./chat-mq.publisher";
import { ChatRepository } from "./chat.repository";
import type { CreateDirectConversationDto, CreateGroupConversationDto, MarkReadDto, SendMessageDto } from "./dto/chat.dto";

export class ChatService {
  constructor(
    private readonly repository = new ChatRepository(),
    private readonly mqPublisher = new ChatMqPublisher()
  ) {}

  async createDirectConversation(input: CreateDirectConversationDto, context: { tenantId: string; userId: string; requestId: string }) {
    if (!input.peerUserId) throw new AppError("VALIDATION_ERROR", "peerUserId is required", 400);
    const conversation = await this.repository.createConversation({
      tenantId: context.tenantId,
      type: "DIRECT",
      title: input.title ?? "Direct security collaboration",
      createdBy: context.userId,
      memberIds: [input.peerUserId],
      sceneType: input.sceneType,
      sceneId: input.sceneId
    });
    this.audit(context, "CHAT_DIRECT_CREATE", conversation.id);
    return conversation;
  }

  async createGroupConversation(input: CreateGroupConversationDto, context: { tenantId: string; userId: string; requestId: string }) {
    if (!input.title) throw new AppError("VALIDATION_ERROR", "title is required", 400);
    if (!Array.isArray(input.memberIds) || input.memberIds.length === 0) throw new AppError("VALIDATION_ERROR", "memberIds is required", 400);
    const conversation = await this.repository.createConversation({
      tenantId: context.tenantId,
      type: "GROUP",
      title: input.title,
      createdBy: context.userId,
      memberIds: input.memberIds,
      sceneType: input.sceneType,
      sceneId: input.sceneId
    });
    this.audit(context, "CHAT_GROUP_CREATE", conversation.id);
    return conversation;
  }

  async getOrCreateSecurityTicketConversation(ticketId: string, context: { tenantId: string; userId: string; requestId: string }) {
    const existing = await this.repository.findSceneConversation(context.tenantId, "SECURITY_TICKET", ticketId);
    if (existing) return existing;
    return this.repository.createConversation({
      tenantId: context.tenantId,
      type: "GROUP",
      title: `Security ticket ${ticketId}`,
      createdBy: context.userId,
      memberIds: [],
      sceneType: "SECURITY_TICKET",
      sceneId: ticketId
    });
  }

  async queryConversations(context: { tenantId: string; userId: string }) {
    return this.repository.queryConversations(context.tenantId, context.userId);
  }

  async queryMessages(conversationId: string, context: { tenantId: string; userId: string }) {
    await this.repository.assertMember(context.tenantId, conversationId, context.userId);
    return this.repository.queryMessages(context.tenantId, conversationId);
  }

  async sendMessage(conversationId: string, input: SendMessageDto, context: { tenantId: string; userId: string; requestId: string }) {
    if (!input.content?.trim()) throw new AppError("VALIDATION_ERROR", "content is required", 400);
    const conversation = await this.repository.findConversation(context.tenantId, conversationId);
    if (!conversation) throw new AppError("CHAT_CONVERSATION_NOT_FOUND", "Conversation not found", 404);
    await this.repository.assertMember(context.tenantId, conversationId, context.userId);

    const messageId = randomUUID();
    const event = {
      eventType: "chat.message.persist" as const,
      messageId,
      tenantId: context.tenantId,
      conversationId,
      senderId: context.userId,
      type: input.type ?? "TEXT" as const,
      content: input.content,
      metadata: input.metadata,
      occurredAt: new Date().toISOString()
    };
    await this.mqPublisher.publishMessagePersist(event);
    broadcastChatMessage({
      tenantId: context.tenantId,
      conversationId,
      messageId,
      senderId: context.userId,
      type: event.type,
      content: event.content,
      createdAt: event.occurredAt
    });
    this.audit(context, "CHAT_MESSAGE_SEND", conversationId);
    return event;
  }

  async persistMessage(input: {
    messageId: string;
    tenantId: string;
    conversationId: string;
    senderId: string;
    type: "TEXT" | "SYSTEM";
    content: string;
    metadata?: Record<string, unknown>;
  }) {
    return this.repository.persistMessage({ id: input.messageId, ...input });
  }

  async markRead(conversationId: string, input: MarkReadDto, context: { tenantId: string; userId: string; requestId: string }) {
    if (!input.messageId) throw new AppError("VALIDATION_ERROR", "messageId is required", 400);
    const member = await this.repository.markRead({ tenantId: context.tenantId, conversationId, userId: context.userId, messageId: input.messageId });
    this.audit(context, "CHAT_MESSAGE_READ", conversationId);
    return member;
  }

  private audit(context: { tenantId: string; userId: string; requestId: string }, action: string, resourceId: string): void {
    writeAuditLog({
      tenantId: context.tenantId,
      operatorId: context.userId,
      action,
      resourceType: "chat_conversation",
      resourceId,
      requestId: context.requestId,
      result: "SUCCESS"
    });
  }
}

export const chatService = new ChatService();
