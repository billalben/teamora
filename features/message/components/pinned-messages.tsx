"use client";

import { useQuery } from "@tanstack/react-query";
import { PinIcon, PinOffIcon } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useRef, useState } from "react";
import { IconButton } from "@/components/icon-button";
import { LoadError } from "@/components/load-error";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import { usePinMessage } from "@/features/message/hooks/use-pin-message";
import { messagePath } from "@/features/message/lib/message-link";
import { orpc } from "@/lib/orpc";
import type { Message } from "@/schemas/message";
import { MessagePreview } from "./message-preview";

/** Opens the messages pinned to a channel. */
export function PinnedMessages({ channelId }: { channelId: string }) {
  const [isOpen, setIsOpen] = useState(false);
  // The message that was opened takes the focus.
  const isJumping = useRef(false);
  const { data: pins, isPending, refetch } = useQuery(orpc.message.pin.list.queryOptions({ input: { channelId } }));

  const count = pins?.length ?? 0;

  return (
    <Popover
      open={isOpen}
      onOpenChange={(open) => {
        isJumping.current = false;
        setIsOpen(open);
      }}
    >
      <PopoverTrigger
        render={
          <Button type="button" size="sm" variant="ghost" className="shrink-0 text-muted-foreground">
            <PinIcon />
            {count > 0 && <span aria-hidden>{count}</span>}
            <span className="sr-only">Pinned messages{count > 0 && `, ${count}`}</span>
          </Button>
        }
      />

      <PopoverContent
        align="end"
        className="w-96 max-w-[calc(100vw-1rem)] gap-0 p-0"
        finalFocus={() => !isJumping.current}
      >
        <PopoverTitle className="border-b px-4 py-3">Pinned messages</PopoverTitle>

        {pins && pins.length > 0 ? (
          <ul className="max-h-[min(24rem,60dvh)] divide-y overflow-y-auto">
            {pins.map((message) => (
              <PinnedMessage
                key={message.id}
                message={message}
                onOpen={() => {
                  isJumping.current = true;
                  setIsOpen(false);
                }}
              />
            ))}
          </ul>
        ) : pins ? (
          <p className="px-4 py-6 text-center text-muted-foreground">
            Nothing is pinned yet. Choose &ldquo;Pin message&rdquo; in a message&apos;s menu to keep it here for
            everyone.
          </p>
        ) : isPending ? (
          <p role="status" className="px-4 py-6 text-center text-muted-foreground">
            Loading…
          </p>
        ) : (
          <LoadError message="We couldn't load the pinned messages." onRetry={() => refetch()} />
        )}
      </PopoverContent>
    </Popover>
  );
}

function PinnedMessage({ message, onOpen }: { message: Message; onOpen: () => void }) {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const togglePin = usePinMessage(message);

  return (
    <li className="relative flex items-start gap-1 py-2 pr-2 pl-4 hover:bg-muted/60">
      <Link
        href={messagePath(workspaceId, message)}
        onClick={onOpen}
        className="flex min-w-0 flex-1 outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-ring focus-visible:after:ring-inset"
      >
        <MessagePreview message={message} />
      </Link>

      {/* Above the link, which covers the whole item. */}
      <IconButton label="Unpin" size="icon-sm" className="relative text-muted-foreground" onClick={togglePin}>
        <PinOffIcon />
      </IconButton>
    </li>
  );
}
