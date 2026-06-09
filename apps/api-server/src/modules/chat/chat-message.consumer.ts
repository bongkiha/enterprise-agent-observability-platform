import { MqConsumerBase, type MqMessageContext } from "../mq/mq-consumer.base";
import { chatService } from "./chat.service";
import type { ChatMessagePersistEvent } from "./chat-mq.publisher";

export class ChatMessagePersistConsumer extends MqConsumerBase<ChatMessagePersistEvent & Record<string, unknown>> {
  constructor() {
    super({ queueName: "chat.message.persist.queue" });
  }

  protected async handle(context: MqMessageContext<ChatMessagePersistEvent & Record<string, unknown>>): Promise<void> {
    await chatService.persistMessage(context.payload);
  }
}

let consumer: ChatMessagePersistConsumer | null = null;

export async function startChatMessageConsumer(): Promise<void> {
  consumer ??= new ChatMessagePersistConsumer();
  await consumer.start();
}
