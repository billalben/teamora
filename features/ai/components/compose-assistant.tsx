"use client";

import { useState } from "react";
import { SparklesIcon } from "lucide-react";
import { IconButton } from "@/components/icon-button";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { eventIteratorToStream } from "@orpc/server";
import { client } from "@/lib/orpc";
import type { RichText } from "@/schemas/message";
import { useChat } from "@ai-sdk/react";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import { Skeleton } from "@/components/ui/skeleton";

type ComposeAssistantProps = {
  getContent: () => RichText;
  onAccept?: (text: string) => void;
  disabled?: boolean;
};

export function ComposeAssistant({ getContent, onAccept, disabled }: ComposeAssistantProps) {
  const [openPopover, setOpenPopover] = useState(false);

  const { messages, status, sendMessage, setMessages, stop, error, clearError } = useChat({
    id: `compose-assistant`,
    transport: {
      async sendMessages(options) {
        return eventIteratorToStream(
          await client.ai.compose.generate({ content: getContent() }, { signal: options.abortSignal })
        );
      },
      reconnectToStream() {
        throw new Error("Reconnecting to stream is not supported for this chat");
      },
    },
  });

  const handleOpenPopover = (open: boolean) => {
    setOpenPopover(open);

    if (open) {
      if (disabled) {
        return;
      }

      const hadAssistantMessage = messages.some((m) => m.role === "assistant");

      if (hadAssistantMessage || status !== "ready") {
        return;
      }

      sendMessage({ text: "Rewrite this text" });
    } else {
      stop();
      clearError();

      setMessages([]);
    }
  };

  const lastAssistant = messages.findLast((m) => m.role === "assistant");
  const composeText =
    lastAssistant?.parts
      .filter((p) => p.type === "text")
      .map((p) => p.text)
      .join("\n\n") ?? "";

  return (
    <Popover open={openPopover} onOpenChange={handleOpenPopover}>
      <PopoverTrigger
        render={
          <IconButton label="Rewrite with AI" size="icon-sm" className="text-primary" disabled={disabled}>
            <SparklesIcon />
          </IconButton>
        }
      />

      <PopoverContent className="w-100 max-w-[calc(100vw-2rem)] p-0">
        <div>
          <div className="flex items-center justify-between gap-2 px-4 py-3 border-b">
            <p className="flex items-center gap-2 text-sm font-medium">
              <SparklesIcon className="size-4 text-primary" />
              Rewrite with AI
            </p>

            {status === "streaming" && (
              <Button type="button" variant="outline" size="sm" onClick={stop}>
                Stop
              </Button>
            )}
          </div>

          <div className="px-4 py-3 max-h-80 overflow-y-auto">
            {error ? (
              <div>
                <div className="mb-2 text-sm text-destructive">{error.message}</div>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    clearError();
                    setMessages([]);
                    sendMessage({ text: "Rewrite this text" });
                  }}
                >
                  Try again
                </Button>
              </div>
            ) : composeText ? (
              <>
                {messages.map(({ role, parts }, index) => (
                  <Message from={role} key={index}>
                    <MessageContent>
                      {parts.map((part, i) => {
                        switch (part.type) {
                          case "text":
                            return <MessageResponse key={`${role}-${i}`}>{part.text}</MessageResponse>;
                        }
                      })}
                    </MessageContent>
                  </Message>
                ))}
              </>
            ) : status === "submitted" || status === "streaming" ? (
              <div className="space-y-2">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
              </div>
            ) : (
              <div className="text-sm text-muted-foreground text-center">Click Rewrite to generate</div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t px-3 py-2 bg-muted/30">
          <Button
            type="submit"
            variant="outline"
            size="sm"
            onClick={() => {
              stop();
              clearError();
              setMessages([]);
              setOpenPopover(false);
            }}
            disabled={status === "streaming"}
          >
            Decline
          </Button>

          <Button
            type="submit"
            size="sm"
            onClick={() => {
              if (!composeText) return;
              if (onAccept) onAccept(composeText);

              stop();
              clearError();
              setMessages([]);
              setOpenPopover(false);
            }}
            disabled={!composeText}
          >
            Accept
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
