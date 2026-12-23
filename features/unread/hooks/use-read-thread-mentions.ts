"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { useEffect } from "react";
import { useIsPageVisible } from "@/hooks/use-is-page-visible";
import { orpc } from "@/lib/orpc";
import { refreshUnread } from "@/lib/query/unread-cache";
import { useChannelUnread } from "./use-unread";

type ThreadPosition = { channelId: string; threadId: string; lastReplyId?: string };

/** Marks mentions in a thread as read while it is open. */
export function useReadThreadMentions({ channelId, threadId, lastReplyId }: ThreadPosition) {
  const queryClient = useQueryClient();
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const isVisible = useIsPageVisible();
  const hasMentions = (useChannelUnread(channelId)?.mentionCount ?? 0) > 0;

  useEffect(() => {
    if (!isVisible || !hasMentions) return;

    void orpc.mention.markRead.call({ workspaceId, threadId }).then(
      () => refreshUnread(queryClient),
      // They stay unread, and are tried again the next time the thread is opened.
      () => {}
    );
  }, [queryClient, workspaceId, threadId, lastReplyId, isVisible, hasMentions]);
}
