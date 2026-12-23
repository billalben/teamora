"use client";

import { useQuery } from "@tanstack/react-query";
import { XIcon } from "lucide-react";
import { useMemo } from "react";
import { IconButton } from "@/components/icon-button";
import { LoadError } from "@/components/load-error";
import { SummarizeThread } from "@/features/ai/components/summarize-thread";
import { MessageComposer } from "@/features/message/components/message-composer";
import { MessageItems } from "@/features/message/components/message-items";
import { TypingIndicator } from "@/features/message/components/typing-indicator";
import { MessageListSkeleton } from "@/features/message/components/message-list-skeleton";
import { useJumpToMessage } from "@/features/message/hooks/use-jump-to-message";
import { useStickToBottom } from "@/features/message/hooks/use-stick-to-bottom";
import { useThread } from "@/features/thread/hooks/use-thread";
import { useReadThreadMentions } from "@/features/unread/hooks/use-read-thread-mentions";
import { orpc } from "@/lib/orpc";
import type { ThreadMessages } from "@/lib/query/message-keys";
import { useOutbox } from "@/lib/query/outbox";

/** The thread named in the URL. */
export function ThreadPanel() {
  const { threadId } = useThread();

  // The key gives each thread its own scroll position and composer.
  return threadId && <Thread key={threadId} threadId={threadId} />;
}

function Thread({ threadId }: { threadId: string }) {
  const { closeThread } = useThread();
  const { data, isPending, refetch } = useQuery(
    orpc.message.thread.list.queryOptions({ input: { messageId: threadId } })
  );

  return (
    <section aria-label="Thread" className="flex h-full min-h-0 flex-col bg-background">
      <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b px-4">
        <h2 className="text-base font-semibold">Thread</h2>

        <div className="flex items-center gap-1">
          {data && data.messages.length > 0 && <SummarizeThread messageId={threadId} />}

          <IconButton label="Close thread" onClick={closeThread}>
            <XIcon />
          </IconButton>
        </div>
      </header>

      {data ? (
        <ThreadConversation {...data} />
      ) : isPending ? (
        <MessageListSkeleton />
      ) : (
        <LoadError message="We couldn't load this thread. It may have been deleted." onRetry={() => refetch()} />
      )}
    </section>
  );
}

function ThreadConversation({ parent, messages }: ThreadMessages) {
  const outbox = useOutbox({ channelId: parent.channelId, threadId: parent.id });
  const start = useMemo(() => [parent], [parent]);
  const replies = useMemo(() => [...messages, ...outbox], [messages, outbox]);

  const { scrollRef, contentRef, handleScroll, release } = useStickToBottom({
    lastId: replies.at(-1)?.id,
    followId: outbox.at(-1)?.id,
  });

  useReadThreadMentions({ channelId: parent.channelId, threadId: parent.id, lastReplyId: messages.at(-1)?.id });

  useJumpToMessage({
    containerRef: scrollRef,
    messages: replies,
    isEnabled: true,
    isLoading: false,
    onJump: release,
  });

  return (
    <>
      <div ref={scrollRef} onScroll={handleScroll} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div ref={contentRef} className="pb-4">
          <MessageItems messages={start} />

          {replies.length > 0 && (
            <p className="flex items-center gap-3 px-4 pt-3 text-xs text-muted-foreground">
              {replies.length} {replies.length === 1 ? "reply" : "replies"}
              <span aria-hidden className="h-px flex-1 bg-border" />
            </p>
          )}

          <MessageItems messages={replies} previous={parent} />
        </div>
      </div>

      <div className="px-4 pt-1">
        <MessageComposer channelId={parent.channelId} threadId={parent.id} label="Reply…" />
        <TypingIndicator channelId={parent.channelId} threadId={parent.id} />
      </div>
    </>
  );
}
