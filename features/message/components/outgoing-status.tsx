"use client";

import { CircleAlertIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSendMessage } from "@/features/message/hooks/use-send-message";
import type { OutgoingMessage } from "@/lib/query/outbox";

/** What happened to a message that isn't on the server, and what to do about it. */
export function OutgoingStatus({ message }: { message: OutgoingMessage }) {
  const { retry, edit, discard } = useSendMessage(message);

  if (message.delivery === "sending") {
    return (
      <span role="status" className="sr-only">
        Sending…
      </span>
    );
  }

  return (
    <div role="alert" className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
      <span className="flex items-center gap-1.5 text-destructive">
        <CircleAlertIcon aria-hidden className="size-3.5 shrink-0" />
        Not sent. {message.error}
      </span>

      <span className="flex items-center gap-1">
        <Button size="xs" variant="outline" onClick={() => retry(message)}>
          Try again
        </Button>
        <Button size="xs" variant="ghost" onClick={() => edit(message)}>
          Edit
        </Button>
        <Button size="xs" variant="ghost" onClick={() => discard(message)}>
          Discard
        </Button>
      </span>
    </div>
  );
}
