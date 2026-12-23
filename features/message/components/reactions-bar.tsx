"use client";

import { useCurrentUser } from "@/features/auth/providers/current-user-provider";
import { groupReactions } from "@/features/message/lib/group-reactions";
import { cn } from "@/lib/utils";
import type { Reaction } from "@/schemas/message";
import { EmojiReaction } from "./emoji-reaction";

type ReactionsBarProps = {
  reactions: Reaction[];
  onToggle: (emoji: string) => void;
};

export function ReactionsBar({ reactions, onToggle }: ReactionsBarProps) {
  const { id: userId } = useCurrentUser();

  if (reactions.length === 0) return null;

  return (
    <div className="mt-1 flex flex-wrap items-center gap-1">
      {groupReactions(reactions, userId).map(({ emoji, count, reactedByMe }) => (
        <button
          key={emoji}
          type="button"
          aria-pressed={reactedByMe}
          aria-label={`${emoji} ${count} ${count === 1 ? "reaction" : "reactions"}`}
          onClick={() => onToggle(emoji)}
          className={cn(
            "inline-flex h-7 items-center gap-1.5 rounded-full border px-2 text-xs tabular-nums transition-colors outline-none hover:border-foreground/30 focus-visible:ring-2 focus-visible:ring-ring",
            reactedByMe ? "border-primary/40 bg-primary/10 font-medium" : "bg-muted text-muted-foreground"
          )}
        >
          <span aria-hidden className="text-sm">
            {emoji}
          </span>
          <span aria-hidden>{count}</span>
        </button>
      ))}

      <EmojiReaction onSelectEmoji={onToggle} />
    </div>
  );
}
