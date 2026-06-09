import { In } from "typeorm";
import { AppDataSource } from "../../config/data-source";
import { AppError } from "../../middlewares/error.middleware";
import { ChatConversation } from "./entities/chat-conversation.entity";
import { ChatMember } from "./entities/chat-member.entity";
import { ChatMessage } from "./entities/chat-message.entity";

export class ChatRepository {
  async createConversation(input: {
    tenantId: string;
    type: "DIRECT" | "GROUP";
    title: string;
    createdBy: string;
    memberIds: string[];
    sceneType?: "SECURITY_TICKET" | "RISK_EVENT" | "MANUAL";
    sceneId?: string;
  }): Promise<ChatConversation> {
    return AppDataSource.transaction(async (manager) => {
      const conversationRepo = manager.getRepository(ChatConversation);
      const memberRepo = manager.getRepository(ChatMember);
      const conversation = await conversationRepo.save(conversationRepo.create({
        tenantId: input.tenantId,
        type: input.type,
        title: input.title,
        createdBy: input.createdBy,
        sceneType: input.sceneType ?? null,
        sceneId: input.sceneId ?? null
      }));
      const uniqueMemberIds = [...new Set([input.createdBy, ...input.memberIds])];
      await memberRepo.save(uniqueMemberIds.map((userId) => memberRepo.create({
        tenantId: input.tenantId,
        conversationId: conversation.id,
        userId,
        role: userId === input.createdBy ? "OWNER" : "MEMBER"
      })));
      return conversation;
    });
  }

  async findConversation(tenantId: string, conversationId: string): Promise<ChatConversation | null> {
    return AppDataSource.getRepository(ChatConversation).findOne({ where: { tenantId, id: conversationId } });
  }

  async findSceneConversation(tenantId: string, sceneType: string, sceneId: string): Promise<ChatConversation | null> {
    return AppDataSource.getRepository(ChatConversation).findOne({ where: { tenantId, sceneType: sceneType as never, sceneId } });
  }

  async assertMember(tenantId: string, conversationId: string, userId: string): Promise<void> {
    const member = await AppDataSource.getRepository(ChatMember).findOne({ where: { tenantId, conversationId, userId } });
    if (!member) throw new AppError("CHAT_FORBIDDEN", "User is not a conversation member", 403);
  }

  async persistMessage(input: {
    id: string;
    tenantId: string;
    conversationId: string;
    senderId: string;
    type: "TEXT" | "SYSTEM";
    content: string;
    metadata?: Record<string, unknown>;
  }): Promise<ChatMessage> {
    const repo = AppDataSource.getRepository(ChatMessage);
    const existing = await repo.findOne({ where: { id: input.id } });
    if (existing) return existing;
    return repo.save(repo.create({ ...input, metadata: input.metadata ?? null }));
  }

  async queryMessages(tenantId: string, conversationId: string, limit = 50): Promise<ChatMessage[]> {
    return AppDataSource.getRepository(ChatMessage).find({
      where: { tenantId, conversationId },
      order: { createdAt: "ASC" },
      take: limit
    });
  }

  async queryConversations(tenantId: string, userId: string): Promise<ChatConversation[]> {
    const members = await AppDataSource.getRepository(ChatMember).find({ where: { tenantId, userId } });
    if (members.length === 0) return [];
    return AppDataSource.getRepository(ChatConversation).find({
      where: { tenantId, id: In(members.map((item) => item.conversationId)) },
      order: { updatedAt: "DESC" }
    });
  }

  async markRead(input: { tenantId: string; conversationId: string; userId: string; messageId: string }): Promise<ChatMember> {
    const repo = AppDataSource.getRepository(ChatMember);
    const member = await repo.findOne({ where: { tenantId: input.tenantId, conversationId: input.conversationId, userId: input.userId } });
    if (!member) throw new AppError("CHAT_FORBIDDEN", "User is not a conversation member", 403);
    member.lastReadMessageId = input.messageId;
    member.lastReadAt = new Date();
    return repo.save(member);
  }
}
