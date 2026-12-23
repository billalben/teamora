import type { InfiniteData } from "@tanstack/react-query";
import { orpc } from "@/lib/orpc";
import type { Message } from "@/schemas/message";

export const MESSAGE_PAGE_SIZE = 25;

export type InfiniteMessages = InfiniteData<{ items: Message[]; nextCursor: string | null }>;
export type ThreadMessages = { parent: Message; messages: Message[] };

export function messageListInfiniteKey(channelId: string) {
  return orpc.message.list.key({
    type: "infinite",
    input: { channelId, cursor: undefined, limit: MESSAGE_PAGE_SIZE },
  });
}

export function threadMessagesKey(threadId: string) {
  return orpc.message.thread.list.key({ type: "query", input: { messageId: threadId } });
}
