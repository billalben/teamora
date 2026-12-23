"use client";

import { useQuery } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { orpc } from "@/lib/orpc";

function useUnreadOptions() {
  const { workspaceId } = useParams<{ workspaceId: string }>();

  return orpc.channel.unread.list.queryOptions({ input: { workspaceId } });
}

/** What is left to read in a channel. Undefined until it is known. */
export function useChannelUnread(channelId: string) {
  return useQuery({
    ...useUnreadOptions(),
    select: (channels) => channels.find((unread) => unread.channelId === channelId),
  }).data;
}

/** Unread mentions across the workspace. */
export function useMentionCount() {
  const { data } = useQuery({
    ...useUnreadOptions(),
    select: (channels) => channels.reduce((total, { mentionCount }) => total + mentionCount, 0),
  });

  return data ?? 0;
}
