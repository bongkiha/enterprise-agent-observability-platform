export interface ChatConversation {
  id: string;
  tenantId: string;
  type: "DIRECT" | "GROUP";
  title: string;
  sceneType: string | null;
  sceneId: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  tenantId: string;
  conversationId: string;
  senderId: string;
  type: "TEXT" | "SYSTEM";
  content: string;
  createdAt: string;
}

export interface ChatMessageEvent {
  tenantId: string;
  conversationId: string;
  messageId: string;
  senderId: string;
  content: string;
  type: "TEXT" | "SYSTEM";
  createdAt: string;
}
