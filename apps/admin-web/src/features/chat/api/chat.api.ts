import { apiRequest } from "@/api/request";
import type { ChatConversation, ChatMessage, ChatMessageEvent } from "../types/chat.types";

export function getOrCreateTicketConversation(ticketId: string) {
  return apiRequest<ChatConversation>({
    method: "POST",
    url: `/api/chat/security-tickets/${ticketId}/conversation`
  });
}

export function queryMessages(conversationId: string) {
  return apiRequest<ChatMessage[]>({
    method: "GET",
    url: `/api/chat/conversations/${conversationId}/messages`
  });
}

export function sendChatMessage(conversationId: string, content: string) {
  return apiRequest<ChatMessageEvent>({
    method: "POST",
    url: `/api/chat/conversations/${conversationId}/messages`,
    data: { content }
  });
}

export function markChatRead(conversationId: string, messageId: string) {
  return apiRequest<{ id: string }>({
    method: "POST",
    url: `/api/chat/conversations/${conversationId}/read`,
    data: { messageId }
  });
}
