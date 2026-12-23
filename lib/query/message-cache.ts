import type { QueryClient, QueryKey } from "@tanstack/react-query";
import {
  type InfiniteMessages,
  messageListInfiniteKey,
  type ThreadMessages,
  threadMessagesKey,
} from "@/lib/query/message-keys";
import type { Message, Reaction, RichText } from "@/schemas/message";
import type { PublicUser } from "@/schemas/user";

/**
 * A message can be cached twice: in its channel list and in a thread, either as
 * the parent or as a reply. Every update goes through both places.
 */
type MessageLocation = Pick<Message, "id" | "channelId" | "threadId">;

export function buildOptimisticMessage(input: {
  content: RichText;
  channelId: string;
  threadId?: string;
  imageUrl?: string;
  author: PublicUser;
}): Message {
  return {
    id: `optimistic-${crypto.randomUUID()}`,
    channelId: input.channelId,
    threadId: input.threadId ?? null,
    content: input.content,
    imageUrl: input.imageUrl ?? null,
    createdAt: new Date(),
    editedAt: null,
    deletedAt: null,
    author: { id: input.author.id, name: input.author.name, image: input.author.image },
    reactions: [],
    replyCount: 0,
  };
}

/**
 * Pauses refetches and returns a function that restores the cached messages, for
 * undoing an optimistic update.
 */
export async function snapshotMessages(queryClient: QueryClient, location: MessageLocation) {
  const keys: QueryKey[] = [
    messageListInfiniteKey(location.channelId),
    threadMessagesKey(location.threadId ?? location.id),
  ];
  // A list that is still loading has nothing to protect, so let it finish.
  const loadedKeys = keys.filter((queryKey) => queryClient.getQueryData(queryKey) !== undefined);

  await Promise.all(loadedKeys.map((queryKey) => queryClient.cancelQueries({ queryKey })));

  const snapshots = loadedKeys.map((queryKey) => [queryKey, queryClient.getQueryData(queryKey)] as const);

  return () => {
    for (const [queryKey, data] of snapshots) queryClient.setQueryData(queryKey, data);
  };
}

function hasMessage(data: InfiniteMessages, messageId: string) {
  return data.pages.some((page) => page.items.some((item) => item.id === messageId));
}

function addToChannel(queryClient: QueryClient, message: Message) {
  const queryKey = messageListInfiniteKey(message.channelId);

  if (!queryClient.getQueryData(queryKey)) {
    // The list is still loading and may have missed this message.
    void queryClient.invalidateQueries({ queryKey });
    return;
  }

  queryClient.setQueryData<InfiniteMessages>(queryKey, (old) => {
    if (!old || hasMessage(old, message.id)) return old;

    const [first, ...rest] = old.pages;

    return { ...old, pages: [{ ...first, items: [message, ...first.items] }, ...rest] };
  });
}

function addToThread(queryClient: QueryClient, threadId: string, reply: Message) {
  queryClient.setQueryData<ThreadMessages>(threadMessagesKey(threadId), (old) => {
    if (!old || old.messages.some((message) => message.id === reply.id)) return old;

    return { ...old, messages: [...old.messages, reply] };
  });
}

/** Adds a new message to the channel, or a reply to its thread. */
export function addMessage(queryClient: QueryClient, message: Message) {
  if (!message.threadId) {
    addToChannel(queryClient, message);
    return;
  }

  const { threadId, channelId } = message;

  addToThread(queryClient, threadId, message);
  updateMessage(queryClient, { id: threadId, channelId, threadId: null }, (parent) => ({
    ...parent,
    replyCount: parent.replyCount + 1,
  }));
}

/** Swaps an optimistic message for the saved one. */
export function replaceOptimisticMessage(queryClient: QueryClient, optimisticId: string, message: Message) {
  updateMessage(queryClient, { ...message, id: optimisticId, threadId: message.threadId }, () => message);

  // A refetch may have dropped the optimistic copy in the meantime.
  if (message.threadId) {
    addToThread(queryClient, message.threadId, message);
  } else {
    addToChannel(queryClient, message);
  }
}

/** Applies a change everywhere a message is cached, leaving other items untouched. */
export function updateMessage(
  queryClient: QueryClient,
  location: MessageLocation,
  updater: (message: Message) => Message
) {
  const apply = (message: Message) => (message.id === location.id ? updater(message) : message);

  queryClient.setQueryData<InfiniteMessages>(messageListInfiniteKey(location.channelId), (old) => {
    if (!old || !hasMessage(old, location.id)) return old;

    return {
      ...old,
      pages: old.pages.map((page) =>
        page.items.some((item) => item.id === location.id) ? { ...page, items: page.items.map(apply) } : page
      ),
    };
  });

  queryClient.setQueryData<ThreadMessages>(threadMessagesKey(location.threadId ?? location.id), (old) => {
    if (!old) return old;

    return { parent: apply(old.parent), messages: old.messages.map(apply) };
  });
}

/** Stores a message sent by the server over whatever was cached. */
export function setMessage(queryClient: QueryClient, message: Message) {
  updateMessage(queryClient, message, () => message);
}

export function toggleReaction(reactions: Reaction[], emoji: string, userId: string) {
  const others = reactions.filter((reaction) => reaction.emoji !== emoji || reaction.userId !== userId);

  return others.length < reactions.length ? others : [...reactions, { emoji, userId }];
}
