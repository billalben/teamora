import type { Message } from "@/schemas/message";

export type MissedMessages = {
  since: Date;
  /** Other people's messages among those that are loaded. */
  count: number;
  /** Some of the missed messages aren't loaded yet. */
  isMore: boolean;
};

type ReadingPosition = {
  /** From oldest to newest. */
  messages: Message[];
  /** Where the reader left off. */
  since: Date;
  /** When they caught up. Later messages came in while they were reading. */
  until: Date | null;
  currentUserId: string;
  hasOlder: boolean;
};

/** What was new to someone when they arrived, and which message to start from. */
export function findMissed({ messages, since, until, currentUserId, hasOlder }: ReadingPosition) {
  const later = messages.filter(({ createdAt }) => createdAt > since);

  // Once someone has answered, nothing is new to them any more.
  if (later.some(({ author }) => author.id === currentUserId)) return { firstNewId: null, missed: null };

  const isMore = hasOlder && later.length === messages.length;
  const existing = later.filter(({ deletedAt }) => !deletedAt);
  const count = existing.filter(({ createdAt }) => !until || createdAt <= until).length;

  return {
    // Without older messages, there is no telling whether this one is the first.
    firstNewId: isMore ? null : (existing[0]?.id ?? null),
    missed: count > 0 ? ({ since, count, isMore } satisfies MissedMessages) : null,
  };
}
