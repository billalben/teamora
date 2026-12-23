import type { QueryClient, QueryKey } from "@tanstack/react-query";
import { orpc } from "@/lib/orpc";
import {
  type InfiniteMessages,
  messageListInfiniteKey,
  type ThreadMessages,
  threadMessagesKey,
} from "@/lib/query/message-keys";
import type { Message, Reaction } from "@/schemas/message";

/**
 * A message can be cached twice: in its channel list and in a thread, either as
 * the parent or as a reply. Every update goes through both places.
 */
type MessageLocation = Pick<Message, "id" | "channelId" | "threadId">;

/**
 * Stops refetches that would overwrite an optimistic update. Call the returned
 * function once the update is settled, to run the ones that were stopped.
 */
export async function pauseMessageRefetches(queryClient: QueryClient, location: MessageLocation) {
  const keys: QueryKey[] = [
    messageListInfiniteKey(location.channelId),
    threadMessagesKey(location.threadId ?? location.id),
  ];
  // A list that is still loading has nothing to protect, so let it finish.
  const refetching = keys.filter((queryKey) => {
    const state = queryClient.getQueryState(queryKey);

    return state?.data !== undefined && state.fetchStatus !== "idle";
  });

  await Promise.all(refetching.map((queryKey) => queryClient.cancelQueries({ queryKey })));

  return () => {
    for (const queryKey of refetching) void queryClient.invalidateQueries({ queryKey });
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

/** Fetches a channel's pinned messages again, if they are on screen. */
export function refreshPins(queryClient: QueryClient, channelId: string) {
  void queryClient.invalidateQueries({ queryKey: orpc.message.pin.list.key({ input: { channelId } }) });
}

export function toggleReaction(reactions: Reaction[], emoji: string, userId: string) {
  const others = reactions.filter((reaction) => reaction.emoji !== emoji || reaction.userId !== userId);

  return others.length < reactions.length ? others : [...reactions, { emoji, userId }];
}
