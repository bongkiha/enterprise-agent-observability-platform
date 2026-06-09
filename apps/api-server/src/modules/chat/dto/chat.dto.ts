export interface CreateDirectConversationDto {
  peerUserId: string;
  title?: string;
  sceneType?: "SECURITY_TICKET" | "RISK_EVENT" | "MANUAL";
  sceneId?: string;
}

export interface CreateGroupConversationDto {
  title: string;
  memberIds: string[];
  sceneType?: "SECURITY_TICKET" | "RISK_EVENT" | "MANUAL";
  sceneId?: string;
}

export interface SendMessageDto {
  content: string;
  type?: "TEXT" | "SYSTEM";
  metadata?: Record<string, unknown>;
}

export interface MarkReadDto {
  messageId: string;
}
