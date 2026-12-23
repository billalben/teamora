import type { Reaction } from "@/schemas/message";

export type ReactionGroup = { emoji: string; count: number; reactedByMe: boolean };

export function groupReactions(reactions: Reaction[], userId: string): ReactionGroup[] {
  const groups = new Map<string, ReactionGroup>();

  for (const reaction of reactions) {
    const group = groups.get(reaction.emoji) ?? { emoji: reaction.emoji, count: 0, reactedByMe: false };

    group.count++;
    group.reactedByMe ||= reaction.userId === userId;
    groups.set(reaction.emoji, group);
  }

  return [...groups.values()];
}
