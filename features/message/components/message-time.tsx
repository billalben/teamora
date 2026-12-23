"use client";

import { formatClockTime, formatDay, formatFullDate, formatMessageTime } from "@/features/message/lib/format-time";
import { useCurrentMinute } from "@/hooks/use-current-minute";
import { cn } from "@/lib/utils";

type MessageTimeProps = {
  date: Date;
  /** Only the time of day, where there is no room for more. */
  compact?: boolean;
  className?: string;
};

export function MessageTime({ date, compact = false, className }: MessageTimeProps) {
  const now = useCurrentMinute();

  return (
    <time
      dateTime={date.toISOString()}
      title={formatFullDate(date)}
      className={cn("text-xs text-muted-foreground", className)}
    >
      {compact ? formatClockTime(date) : formatMessageTime(date, now)}
    </time>
  );
}

export function DaySeparator({ date }: { date: Date }) {
  const now = useCurrentMinute();

  return (
    <div className="flex items-center gap-3 px-4 pt-5 pb-1 text-xs font-medium text-muted-foreground">
      <span aria-hidden className="h-px flex-1 bg-border" />
      <h3>{formatDay(date, now)}</h3>
      <span aria-hidden className="h-px flex-1 bg-border" />
    </div>
  );
}

/** Shows where new messages start. */
export function NewSeparator() {
  return (
    <div className="flex items-center gap-3 px-4 pt-3 text-xs font-semibold text-primary">
      <span aria-hidden className="h-px flex-1 bg-primary/50" />
      <h3>New</h3>
    </div>
  );
}
