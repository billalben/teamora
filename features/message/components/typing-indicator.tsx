"use client";

import { useQuery } from "@tanstack/react-query";
import { useCurrentUser } from "@/features/auth/providers/current-user-provider";
import { useTyping } from "@/features/channel/providers/channel-realtime-provider";
import { describeTyping } from "@/features/message/lib/typing";
import { orpc } from "@/lib/orpc";

/** Sits under the composer and keeps its height, so nothing moves when someone starts typing. */
export function TypingIndicator({ channelId, threadId }: { channelId: string; threadId: string | null }) {
  const { id: currentUserId } = useCurrentUser();
  const { typists } = useTyping();
  const { data: audience = [] } = useQuery(orpc.channel.audience.queryOptions({ input: { channelId } }));

  const names = typists
    .filter((typist) => typist.threadId === threadId && typist.userId !== currentUserId)
    .flatMap(({ userId }) => audience.find(({ id }) => id === userId)?.name ?? []);

  return <p className="h-5 truncate px-1 text-xs leading-5 text-muted-foreground">{describeTyping(names)}</p>;
}
