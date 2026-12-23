import { Badge } from "@/components/ui/badge";

const MAX_SHOWN = 99;

const format = (count: number) => (count > MAX_SHOWN ? `${MAX_SHOWN}+` : count);

/** The counts next to a channel. Mentions stand out, since someone is waiting for an answer. */
export function ChannelUnreadBadge({ unreadCount, mentionCount }: { unreadCount: number; mentionCount: number }) {
  return (
    <span className="ml-auto flex shrink-0 items-center gap-1">
      {mentionCount > 0 && (
        <Badge className="tabular-nums">
          <span aria-hidden>@{format(mentionCount)}</span>
          <span className="sr-only">
            {mentionCount} unread {mentionCount === 1 ? "mention" : "mentions"}
          </span>
        </Badge>
      )}

      {unreadCount > 0 && (
        <Badge variant="outline" className="bg-background tabular-nums">
          {format(unreadCount)}
          <span className="sr-only">unread {unreadCount === 1 ? "message" : "messages"}</span>
        </Badge>
      )}
    </span>
  );
}
