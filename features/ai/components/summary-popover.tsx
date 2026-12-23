"use client";

import { useChat } from "@ai-sdk/react";
import { eventIteratorToStream } from "@orpc/client";
import type { UIMessage, UIMessageChunk } from "ai";
import { SparklesIcon } from "lucide-react";
import { type ComponentProps, type ReactElement, type ReactNode, useState } from "react";
import { MessageResponse } from "@/components/ai-elements/message";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";

type SummaryPopoverProps<TMetadata> = {
  /** Identifies what is summarized. */
  id: string;
  title: string;
  trigger: ReactElement;
  generate: (signal: AbortSignal | undefined) => Promise<AsyncIteratorObject<UIMessageChunk<TMetadata>, unknown, void>>;
  /** Shows the Markdown so far. The metadata arrives before the text. */
  children: (text: string, metadata: TMetadata | undefined, close: () => void) => ReactNode;
};

/** Streams an AI summary when it opens, and drops it when it closes. */
export function SummaryPopover<TMetadata>({ id, title, trigger, generate, children }: SummaryPopoverProps<TMetadata>) {
  const [isOpen, setIsOpen] = useState(false);

  const { messages, status, sendMessage, setMessages, stop, error, clearError } = useChat<UIMessage<TMetadata>>({
    id,
    transport: {
      sendMessages: async ({ abortSignal }) => eventIteratorToStream(await generate(abortSignal)),
      reconnectToStream: async () => null,
    },
  });

  // The request says it all: the text only starts the exchange.
  const start = () => void sendMessage({ text: title });

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);

    if (open) {
      start();
    } else {
      void stop();
      clearError();
      setMessages([]);
    }
  };

  const answer = messages.findLast(({ role }) => role === "assistant");
  const text = answer?.parts.map((part) => (part.type === "text" ? part.text : "")).join("") ?? "";
  const isRunning = status === "submitted" || status === "streaming";

  return (
    <Popover open={isOpen} onOpenChange={handleOpenChange}>
      <PopoverTrigger render={trigger} />

      <PopoverContent className="w-100 max-w-[calc(100vw-1rem)] gap-0 p-0" align="end">
        <div className="flex min-h-12 items-center justify-between gap-2 border-b px-4 py-2">
          <PopoverTitle className="flex items-center gap-2">
            <SparklesIcon aria-hidden className="size-4 text-primary" />
            {title}
          </PopoverTitle>

          {isRunning && (
            <Button type="button" variant="outline" size="sm" onClick={stop}>
              Stop
            </Button>
          )}
        </div>

        <div className="max-h-80 overflow-y-auto px-4 py-3" aria-busy={isRunning}>
          {error ? (
            <div role="alert" className="space-y-2">
              <p className="text-destructive">{error.message}</p>
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  clearError();
                  setMessages([]);
                  start();
                }}
              >
                Try again
              </Button>
            </div>
          ) : text ? (
            children(text, answer?.metadata, () => handleOpenChange(false))
          ) : isRunning ? (
            <div role="status" className="space-y-2">
              <span className="sr-only">Writing…</span>
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
            </div>
          ) : (
            <p className="text-center text-muted-foreground">Stopped before anything was written.</p>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

/** Never loads images: their address could carry what the AI has read. */
const NO_IMAGES = { img: () => null };

type SummaryTextProps = { children: string; components?: ComponentProps<typeof MessageResponse>["components"] };

export function SummaryText({ children, components }: SummaryTextProps) {
  return <MessageResponse components={{ ...components, ...NO_IMAGES }}>{children}</MessageResponse>;
}
