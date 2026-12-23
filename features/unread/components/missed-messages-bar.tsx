"use client";

import { XIcon } from "lucide-react";
import { IconButton } from "@/components/icon-button";
import { CatchUp } from "@/features/ai/components/catch-up";
import { formatClockTime, formatDay } from "@/features/message/lib/format-time";
import type { MissedMessages } from "@/features/unread/lib/missed-messages";
import { useCurrentMinute } from "@/hooks/use-current-minute";

type MissedMessagesBarProps = { channelId: string; missed: MissedMessages; onDismiss: () => void };

/** Offers a summary when there is too much to read at a glance. */
export function MissedMessagesBar({ channelId, missed: { since, count, isMore }, onDismiss }: MissedMessagesBarProps) {
  const now = useCurrentMinute();
  const day = formatDay(since, now);

  return (
    <div className="flex shrink-0 items-center gap-2 border-b bg-accent/40 py-1 pr-2 pl-4 text-xs">
      <p className="min-w-0 flex-1 truncate">
        <span className="font-semibold">
          {count}
          {isMore && "+"} new messages
        </span>{" "}
        since {day === "Today" ? "" : `${day}, `}
        {formatClockTime(since)}
      </p>

      <CatchUp channelId={channelId} since={since} />

      <IconButton label="Dismiss" size="icon-xs" onClick={onDismiss}>
        <XIcon />
      </IconButton>
    </div>
  );
}
