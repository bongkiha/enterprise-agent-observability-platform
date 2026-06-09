import { useEffect, useMemo, useState } from "react";
import { useNotificationStore } from "@/shared/realtime/notification.store";
import { markChatRead, queryMessages, sendChatMessage } from "../api/chat.api";
import type { ChatMessage, ChatMessageEvent } from "../types/chat.types";

interface ChatWindowProps {
  conversationId: string;
  title: string;
}

export function ChatWindow({ conversationId, title }: ChatWindowProps) {
  const events = useNotificationStore((state) => state.events);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [content, setContent] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    void queryMessages(conversationId).then(setMessages);
  }, [conversationId]);

  const latestChatEvent = useMemo(
    () => events.find((event) => event.type === "chat.message.created" && (event.payload as ChatMessageEvent).conversationId === conversationId),
    [conversationId, events]
  );

  useEffect(() => {
    if (!latestChatEvent) return;
    const payload = latestChatEvent.payload as ChatMessageEvent;
    setMessages((current) => {
      if (current.some((item) => item.id === payload.messageId)) return current;
      return [
        ...current,
        {
          id: payload.messageId,
          tenantId: payload.tenantId,
          conversationId: payload.conversationId,
          senderId: payload.senderId,
          type: payload.type,
          content: payload.content,
          createdAt: payload.createdAt
        }
      ];
    });
    void markChatRead(conversationId, payload.messageId);
  }, [conversationId, latestChatEvent]);

  const submit = async () => {
    if (!content.trim()) return;
    setSending(true);
    try {
      await sendChatMessage(conversationId, content.trim());
      setContent("");
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="chat-panel">
      <div className="panel-title">
        <h2>{title}</h2>
      </div>
      <div className="chat-message-list">
        {messages.map((message) => (
          <div className="chat-message" key={message.id}>
            <div className="chat-message-meta">
              <strong>{message.senderId}</strong>
              <span>{new Date(message.createdAt).toLocaleString()}</span>
            </div>
            <p>{message.content}</p>
          </div>
        ))}
        {messages.length === 0 ? <div className="empty-inline">暂无协同消息。</div> : null}
      </div>
      <div className="chat-composer">
        <input value={content} onChange={(event) => setContent(event.target.value)} placeholder="输入安全协同消息" />
        <button type="button" disabled={sending} onClick={() => { void submit(); }}>{sending ? "发送中" : "发送"}</button>
      </div>
    </section>
  );
}
