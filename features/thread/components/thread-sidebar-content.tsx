import { useQuery } from "@tanstack/react-query";
import { MessageSquareIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SummarizeThread } from "@/features/ai/components/summarize-thread";
import { MessageComposer } from "@/features/message/components/message-composer";
import { MessageRow } from "@/features/message/components/message-row";
import { useThread } from "@/features/thread/providers/thread-provider";
import { orpc } from "@/lib/orpc";
import { ThreadSidebarSkeleton } from "./thread-sidebar-skeleton";

export function ThreadSidebarContent() {
  const { selectedThreadId } = useThread();

  // The key gives each thread its own draft.
  return selectedThreadId && <Thread key={selectedThreadId} threadId={selectedThreadId} />;
}

function Thread({ threadId }: { threadId: string }) {
  const { closeThread } = useThread();
  const { data, isPending, refetch } = useQuery(
    orpc.message.thread.list.queryOptions({ input: { messageId: threadId } })
  );

  if (isPending) {
    return <ThreadSidebarSkeleton />;
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-background">
      <div className="flex h-14 shrink-0 items-center justify-between border-b px-4">
        <div className="flex items-center gap-2">
          <MessageSquareIcon className="size-4" />
          <h2 className="text-sm font-medium">Thread</h2>
        </div>

        <div className="flex items-center gap-2">
          <SummarizeThread messageId={threadId} />

          <Button variant="outline" size="icon" onClick={closeThread} aria-label="Close thread">
            <XIcon className="size-4" />
          </Button>
        </div>
      </div>

      {data ? (
        <>
          <div className="flex-1 overflow-y-auto bg-muted/20 p-2">
            <MessageRow message={data.parent} />

            <p className="p-2 text-xs text-muted-foreground">
              {data.messages.length} {data.messages.length === 1 ? "reply" : "replies"}
            </p>

            <div className="space-y-2">
              {data.messages.map((reply) => (
                <MessageRow key={reply.id} message={reply} />
              ))}
            </div>
          </div>

          <div className="border-t p-4">
            <MessageComposer channelId={data.parent.channelId} threadId={threadId} />
          </div>
        </>
      ) : (
        <div className="grid flex-1 place-content-center justify-items-center gap-3 text-sm text-muted-foreground">
          <p>We couldn&apos;t load this thread.</p>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Try again
          </Button>
        </div>
      )}
    </div>
  );
}
