"use client";

import { UserAvatar } from "@/components/user-avatar";
import { createExcerpt } from "@/features/message/lib/excerpt";
import { formatClockTime, formatDay, formatFullDate } from "@/features/message/lib/format-time";
import { useCurrentMinute } from "@/hooks/use-current-minute";
import { toPlainText } from "@/lib/rich-text/plain-text";
import type { Message } from "@/schemas/message";

type MessagePreviewProps = {
  message: Message;
  channelName?: string;
  /** Marks the words that were searched for. */
  query?: string;
};

/** A message in short, outside of its conversation. */
export function MessagePreview({ message, channelName, query = "" }: MessagePreviewProps) {
  const now = useCurrentMinute();
  const text = message.content ? toPlainText(message.content) : "";

  return (
    <div className="flex min-w-0 flex-1 gap-2.5">
      <UserAvatar user={message.author} className="mt-0.5 size-6 text-xs" />

      <div className="min-w-0 flex-1">
        <p className="flex items-baseline gap-x-1.5 text-xs text-muted-foreground">
          <span className="truncate text-sm font-medium text-foreground">{message.author.name}</span>
          {channelName && (
            <span className="truncate">
              {message.threadId ? "in a thread in" : "in"} #{channelName}
            </span>
          )}
          <time
            dateTime={message.createdAt.toISOString()}
            title={formatFullDate(message.createdAt)}
            className="ml-auto shrink-0"
          >
            {formatDay(message.createdAt, now)}, {formatClockTime(message.createdAt)}
          </time>
        </p>

        <p className="line-clamp-2 text-sm wrap-break-word">
          {text.trim() ? (
            createExcerpt(text, query).map((part, index) =>
              part.isMatch ? (
                <mark key={index} className="rounded-xs bg-primary/20 text-foreground">
                  {part.text}
                </mark>
              ) : (
                part.text
              )
            )
          ) : (
            <span className="text-muted-foreground italic">Image</span>
          )}
        </p>
      </div>
    </div>
  );
}
