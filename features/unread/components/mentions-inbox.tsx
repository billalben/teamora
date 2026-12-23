"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AtSignIcon, CheckCheckIcon } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { LoadError } from "@/components/load-error";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { UserAvatar } from "@/components/user-avatar";
import { ChannelsTrigger } from "@/features/channel/components/channels-trigger";
import { MessageListSkeleton } from "@/features/message/components/message-list-skeleton";
import { MessageTime } from "@/features/message/components/message-time";
import { SafeContent } from "@/features/message/components/rich-text-editor/safe-content";
import { messagePath } from "@/features/message/lib/message-link";
import { orpc } from "@/lib/orpc";
import { refreshUnread } from "@/lib/query/unread-cache";
import { cn } from "@/lib/utils";
import type { Mention } from "@/schemas/unread";

/** Messages that name the user, newest first. */
export function MentionsInbox() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const queryClient = useQueryClient();
  const {
    data: mentions,
    isPending,
    refetch,
  } = useQuery(orpc.mention.list.queryOptions({ input: { workspaceId }, refetchOnMount: "always" }));

  const { mutate: markRead, isPending: isMarking } = useMutation({
    mutationFn: (messageId?: string) => orpc.mention.markRead.call({ workspaceId, messageId }),
    onSuccess: () => refreshUnread(queryClient),
    onError: () => toast.error("We couldn't mark this as read."),
  });

  return (
    <main className="flex h-full min-h-0 flex-col">
      <header className="flex h-14 shrink-0 items-center gap-1 border-b px-3">
        <ChannelsTrigger className="shrink-0" />
        <h1 className="min-w-0 flex-1 truncate px-2 text-base font-semibold">Mentions</h1>

        {mentions?.some(({ isRead }) => !isRead) && (
          <Button type="button" size="sm" variant="ghost" disabled={isMarking} onClick={() => markRead(undefined)}>
            <CheckCheckIcon />
            Mark all as read
          </Button>
        )}
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {mentions ? (
          mentions.length > 0 ? (
            <ul className="mx-auto max-w-3xl divide-y">
              {mentions.map((mention) => (
                <MentionItem
                  key={mention.message.id}
                  mention={mention}
                  workspaceId={workspaceId}
                  onOpen={() => {
                    if (!mention.isRead) markRead(mention.message.id);
                  }}
                />
              ))}
            </ul>
          ) : (
            <Empty className="h-full">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <AtSignIcon />
                </EmptyMedia>
                <EmptyTitle>No mentions yet</EmptyTitle>
                <EmptyDescription>When someone writes @ and your name, the message appears here.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          )
        ) : isPending ? (
          <MessageListSkeleton />
        ) : (
          <LoadError message="We couldn't load your mentions." onRetry={() => refetch()} />
        )}
      </div>
    </main>
  );
}

type MentionItemProps = { mention: Mention; workspaceId: string; onOpen: () => void };

function MentionItem({ mention: { message, channelName, isRead }, workspaceId, onOpen }: MentionItemProps) {
  return (
    <li className={cn("relative flex gap-3 px-4 py-3 hover:bg-muted/60", !isRead && "bg-accent/40")}>
      <UserAvatar user={message.author} className="mt-0.5" />

      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
          {/* Covers the whole item, without wrapping links that the message contains. */}
          <Link
            href={messagePath(workspaceId, message)}
            onClick={onOpen}
            className="font-semibold outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset"
          >
            {message.author.name}
            {!isRead && <span className="sr-only">, unread</span>}
          </Link>
          <span className="text-xs text-muted-foreground">
            {message.threadId ? "in a thread in" : "in"} #{channelName}
          </span>
          <MessageTime date={message.createdAt} />
        </p>

        <div className="line-clamp-4 [&_a]:pointer-events-none">
          {message.content && <SafeContent content={message.content} />}
        </div>
      </div>

      {!isRead && <span aria-hidden className="mt-2 size-2 shrink-0 rounded-full bg-primary" />}
    </li>
  );
}
