"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import { ArrowDownIcon, Loader2Icon, MessageCircleIcon } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { LoadError } from "@/components/load-error";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { useJumpToMessage } from "@/features/message/hooks/use-jump-to-message";
import { useStickToBottom } from "@/features/message/hooks/use-stick-to-bottom";
import { MESSAGE_PARAM } from "@/features/message/lib/message-link";
import { useThread } from "@/features/thread/hooks/use-thread";
import { MissedMessagesBar } from "@/features/unread/components/missed-messages-bar";
import { useReadPosition } from "@/features/unread/hooks/use-read-position";
import { orpc } from "@/lib/orpc";
import { MESSAGE_PAGE_SIZE, messageListInfiniteKey } from "@/lib/query/message-keys";
import { isOutgoing, type OutgoingMessage, useOutbox } from "@/lib/query/outbox";
import type { Message } from "@/schemas/message";
import { MessageItems } from "./message-items";
import { MessageListSkeleton } from "./message-list-skeleton";

const LOAD_MORE_THRESHOLD_PX = 300;
/** Fewer are quicker to read than to summarize. */
const MIN_TO_CATCH_UP = 5;

export function MessagesList({ channelId }: { channelId: string }) {
  const outbox = useOutbox({ channelId, threadId: null });

  const query = useInfiniteQuery(
    orpc.message.list.infiniteOptions({
      input: (cursor: string | undefined) => ({ channelId, cursor, limit: MESSAGE_PAGE_SIZE }),
      initialPageParam: undefined,
      queryKey: messageListInfiniteKey(channelId),
      getNextPageParam: (lastPage) => lastPage.nextCursor,
      staleTime: 30_000,
      refetchOnWindowFocus: false,
    })
  );

  const messages = useMemo(() => {
    // Pages and their items both come newest first.
    const saved = query.data?.pages.flatMap(({ items }) => items).reverse() ?? [];

    return [...saved, ...outbox];
  }, [query.data, outbox]);

  if (query.isPending) return <MessageListSkeleton />;

  if (query.isError && !query.data) {
    return <LoadError message="We couldn't load the messages." onRetry={() => query.refetch()} />;
  }

  if (messages.length === 0) {
    return (
      <Empty className="h-full">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <MessageCircleIcon />
          </EmptyMedia>
          <EmptyTitle>No messages yet</EmptyTitle>
          <EmptyDescription>Send a message to get things started.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <LoadedMessages
      channelId={channelId}
      messages={messages}
      lastOutgoingId={outbox.at(-1)?.id}
      hasMore={query.hasNextPage}
      isLoadingMore={query.isFetchingNextPage}
      hasLoadMoreFailed={query.isFetchNextPageError}
      loadMore={() => void query.fetchNextPage()}
    />
  );
}

type LoadedMessagesProps = {
  channelId: string;
  messages: (Message | OutgoingMessage)[];
  lastOutgoingId?: string;
  hasMore: boolean;
  isLoadingMore: boolean;
  hasLoadMoreFailed: boolean;
  loadMore: () => void;
};

function LoadedMessages({
  channelId,
  messages,
  lastOutgoingId,
  hasMore,
  isLoadingMore,
  hasLoadMoreFailed,
  loadMore,
}: LoadedMessagesProps) {
  const { threadId, openThread } = useThread();
  const { scrollRef, contentRef, handleScroll, scrollToBottom, release, isAtBottom, hasUnseen } = useStickToBottom({
    firstId: messages[0].id,
    lastId: messages[messages.length - 1].id,
    // Your own message is always worth following.
    followId: lastOutgoingId,
  });
  const canLoadMore = hasMore && !hasLoadMoreFailed;

  useJumpToMessage({
    containerRef: scrollRef,
    messages,
    // With a thread open, the link points at one of its replies.
    isEnabled: threadId === null,
    loadMore: canLoadMore ? loadMore : undefined,
    isLoading: isLoadingMore,
    onJump: release,
  });

  const isJumping = useSearchParams().has(MESSAGE_PARAM);
  const { firstNewId, missed } = useReadPosition({
    channelId,
    messages: useMemo(() => messages.filter((message) => !isOutgoing(message)), [messages]),
    isAtEnd: isAtBottom && !isJumping,
    hasOlder: hasMore,
  });

  const [dismissedSince, setDismissedSince] = useState<number | null>(null);

  // Tall screens can fit the first page with room to spare, leaving nothing to scroll.
  useEffect(() => {
    const element = scrollRef.current;

    if (element && canLoadMore && !isLoadingMore && element.scrollHeight <= element.clientHeight) loadMore();
  }, [scrollRef, messages, canLoadMore, isLoadingMore, loadMore]);

  return (
    <div className="flex h-full flex-col">
      {missed && missed.count >= MIN_TO_CATCH_UP && missed.since.getTime() !== dismissedSince && (
        <MissedMessagesBar
          channelId={channelId}
          missed={missed}
          onDismiss={() => setDismissedSince(missed.since.getTime())}
        />
      )}

      <div className="relative min-h-0 flex-1">
        {/* Over the list, so the messages don't move when it comes and goes. */}
        {isLoadingMore && (
          <p
            role="status"
            className="absolute top-2 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs text-muted-foreground shadow-sm"
          >
            <Loader2Icon aria-hidden className="size-3.5 animate-spin" />
            Loading older messages…
          </p>
        )}

        <div
          ref={scrollRef}
          role="region"
          aria-label="Messages"
          onScroll={(event) => {
            handleScroll();
            if (event.currentTarget.scrollTop <= LOAD_MORE_THRESHOLD_PX && canLoadMore && !isLoadingMore) loadMore();
          }}
          className="h-full overflow-y-auto overscroll-contain [overflow-anchor:none]"
        >
          <div ref={contentRef} className="flex min-h-full flex-col justify-end pb-4">
            {hasLoadMoreFailed && (
              <p role="alert" className="flex items-center justify-center gap-2 p-3 text-xs text-muted-foreground">
                We couldn&apos;t load older messages.
                <Button size="xs" variant="outline" onClick={loadMore}>
                  Try again
                </Button>
              </p>
            )}

            <MessageItems messages={messages} firstNewId={firstNewId} onOpenThread={openThread} />
          </div>
        </div>

        {!isAtBottom && (
          <Button
            type="button"
            size="sm"
            variant={hasUnseen ? "default" : "outline"}
            className="absolute bottom-3 left-1/2 z-10 -translate-x-1/2 rounded-full shadow-md dark:bg-card dark:data-[unseen=true]:bg-primary"
            data-unseen={hasUnseen}
            onClick={() => scrollToBottom("smooth")}
          >
            <ArrowDownIcon />
            {hasUnseen ? "New messages" : "Latest"}
          </Button>
        )}
      </div>
    </div>
  );
}
