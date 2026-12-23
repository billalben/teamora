import { type QueryClient, skipToken, useQuery } from "@tanstack/react-query";
import type { Message } from "@/schemas/message";

export type StagedAttachment = { id: string; url: string; name: string };

/** A message this user wrote that the server hasn't confirmed yet. */
export type OutgoingMessage = Message & {
  delivery: "sending" | "failed";
  /** Why the last attempt failed. */
  error?: string;
  attachment: StagedAttachment | null;
};

const NO_MESSAGES: OutgoingMessage[] = [];

type Conversation = { channelId: string; threadId: string | null };

const outboxKey = ({ channelId, threadId }: Conversation) => ["outbox", channelId, threadId] as const;

export function isOutgoing(message: Message | OutgoingMessage): message is OutgoingMessage {
  return "delivery" in message;
}

/**
 * Unsent messages of a channel or thread. They live apart from the server's
 * messages, so a refetch never drops one, and leave only when sent or discarded.
 */
export function useOutbox(conversation: Conversation) {
  const { data = NO_MESSAGES } = useQuery<OutgoingMessage[]>({
    queryKey: outboxKey(conversation),
    queryFn: skipToken,
    staleTime: Infinity,
    gcTime: Infinity,
  });

  return data;
}

/** Adds the message, or replaces it when it is already there. */
export function putInOutbox(queryClient: QueryClient, message: OutgoingMessage) {
  queryClient.setQueryData<OutgoingMessage[]>(outboxKey(message), (messages = []) =>
    messages.some(({ id }) => id === message.id)
      ? messages.map((existing) => (existing.id === message.id ? message : existing))
      : [...messages, message]
  );
}

export function removeFromOutbox(queryClient: QueryClient, message: OutgoingMessage) {
  queryClient.setQueryData<OutgoingMessage[]>(outboxKey(message), (messages) =>
    messages?.filter(({ id }) => id !== message.id)
  );
}
