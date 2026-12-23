import type { QueryClient } from "@tanstack/react-query";
import { orpc } from "@/lib/orpc";
import type { ChannelUnread } from "@/schemas/unread";

export const unreadKey = (workspaceId: string) => orpc.channel.unread.list.queryKey({ input: { workspaceId } });

/** Fetches the counts and the mentions again. */
export function refreshUnread(queryClient: QueryClient) {
  void queryClient.invalidateQueries({ queryKey: orpc.channel.unread.list.key() });
  void queryClient.invalidateQueries({ queryKey: orpc.mention.list.key() });
}

/** Counts a new message, unless it was already counted or read: events and fetches can cross. */
export function countMessage(unread: ChannelUnread, createdAt: Date): ChannelUnread {
  if (createdAt <= unread.lastReadAt || (unread.lastUnreadAt && createdAt <= unread.lastUnreadAt)) return unread;

  return { ...unread, unreadCount: unread.unreadCount + 1, lastUnreadAt: createdAt };
}

/** Someone read to the end of the channel. Mentions in threads may still be unread. */
export function markRead(unread: ChannelUnread, lastReadAt: Date): ChannelUnread {
  return lastReadAt > unread.lastReadAt ? { ...unread, unreadCount: 0, lastUnreadAt: null, lastReadAt } : unread;
}

export function updateChannelUnread(
  queryClient: QueryClient,
  { workspaceId, channelId }: { workspaceId: string; channelId: string },
  update: (unread: ChannelUnread) => ChannelUnread
) {
  const queryKey = unreadKey(workspaceId);

  if (!queryClient.getQueryData<ChannelUnread[]>(queryKey)?.some((unread) => unread.channelId === channelId)) {
    // The list is still loading, or the channel is new.
    void queryClient.invalidateQueries({ queryKey });
    return;
  }

  queryClient.setQueryData<ChannelUnread[]>(queryKey, (old) =>
    old?.map((unread) => (unread.channelId === channelId ? update(unread) : unread))
  );
}
