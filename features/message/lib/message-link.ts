import type { Message } from "@/schemas/message";

/** Search parameters of a channel page: the open thread, and the message to jump to. */
export const THREAD_PARAM = "thread";
export const MESSAGE_PARAM = "message";

/** Path that opens a message in its channel, or a reply in its thread. */
export function messagePath(workspaceId: string, message: Pick<Message, "id" | "channelId" | "threadId">) {
  const params = new URLSearchParams();

  if (message.threadId) params.set(THREAD_PARAM, message.threadId);
  params.set(MESSAGE_PARAM, message.id);

  return `/workspace/${workspaceId}/channel/${message.channelId}?${params}`;
}
