"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { useEffect, useEffectEvent, useState } from "react";
import { useCurrentUser } from "@/features/auth/providers/current-user-provider";
import { findMissed } from "@/features/unread/lib/missed-messages";
import { useIsPageVisible } from "@/hooks/use-is-page-visible";
import { orpc } from "@/lib/orpc";
import { markRead, refreshUnread, unreadKey, updateChannelUnread } from "@/lib/query/unread-cache";
import type { Message } from "@/schemas/message";
import { useChannelUnread } from "./use-unread";

type ReadPositionOptions = {
  channelId: string;
  /** From oldest to newest. */
  messages: Message[];
  /** True while the newest message is on screen. */
  isAtEnd: boolean;
  /** Older messages exist that aren't loaded. */
  hasOlder: boolean;
};

type Progress = { isCaughtUp: boolean; leftOffAt: Date | null; caughtUpAt: Date | null };

/**
 * Marks a channel as read while someone looks at its end. Returns what was new
 * when they arrived, and the first of those messages, to show where to start.
 */
export function useReadPosition({ channelId, messages, isAtEnd, hasOlder }: ReadPositionOptions) {
  const queryClient = useQueryClient();
  const { id: currentUserId } = useCurrentUser();
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const unread = useChannelUnread(channelId);
  const isReading = useIsPageVisible() && isAtEnd;

  // Where the reader left off. It stays put while they read, so the divider doesn't follow them.
  const [{ isCaughtUp, leftOffAt, caughtUpAt }, setProgress] = useState<Progress>({
    isCaughtUp: false,
    leftOffAt: null,
    caughtUpAt: null,
  });

  const { mutate: markChannelRead } = useMutation({
    mutationFn: (message: Message) => orpc.channel.unread.markRead.call({ channelId, messageId: message.id }),
    onMutate: async (message) => {
      const queryKey = unreadKey(workspaceId);
      const wasFetching = queryClient.isFetching({ queryKey }) > 0;

      await queryClient.cancelQueries({ queryKey });
      updateChannelUnread(queryClient, { workspaceId, channelId }, (current) => markRead(current, message.createdAt));

      return { needsRefresh: wasFetching || (unread?.mentionCount ?? 0) > 0 };
    },
    onSuccess: (_data, _message, { needsRefresh }) => {
      if (needsRefresh) refreshUnread(queryClient);
    },
  });

  const newest = messages.findLast(({ author, deletedAt }) => author.id !== currentUserId && !deletedAt);
  const hasNew = !!newest && !!unread && newest.createdAt > unread.lastReadAt;

  const catchUp = useEffectEvent(() => {
    if (!unread) return;

    if (!isReading) {
      setProgress((progress) => ({ ...progress, isCaughtUp: false }));
      return;
    }

    setProgress((progress) =>
      hasNew && !progress.isCaughtUp
        ? { isCaughtUp: true, leftOffAt: unread.lastReadAt, caughtUpAt: newest.createdAt }
        : { ...progress, isCaughtUp: true }
    );

    if (hasNew) markChannelRead(newest);
  });

  const isLoaded = !!unread;

  useEffect(() => catchUp(), [isLoaded, isReading, newest?.id]);

  const isArriving = hasNew && !isCaughtUp;
  const since = isArriving ? unread.lastReadAt : leftOffAt;

  if (!since) return { firstNewId: null, missed: null };

  return findMissed({ messages, since, until: isArriving ? null : caughtUpAt, currentUserId, hasOlder });
}
