"use client";

import { useCurrentUser } from "@/features/auth/providers/current-user-provider";
import { orpc } from "@/lib/orpc";
import { toggleReaction } from "@/lib/query/message-cache";
import type { Message } from "@/schemas/message";
import { useOptimisticMessage } from "./use-optimistic-message";

/** Adds or removes the user's reaction. */
export function useToggleReaction(message: Message) {
  const { id: userId } = useCurrentUser();

  const { mutate } = useOptimisticMessage(message, {
    mutationFn: (emoji: string) => orpc.message.reaction.toggle.call({ messageId: message.id, emoji }),
    apply: (current, emoji) => ({ ...current, reactions: toggleReaction(current.reactions, emoji, userId) }),
    settle: (current, { reactions }) => ({ ...current, reactions }),
  });

  return mutate;
}
