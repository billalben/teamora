"use client";

import { orpc } from "@/lib/orpc";
import type { Message } from "@/schemas/message";
import { useOptimisticMessage } from "./use-optimistic-message";

/** Pins a message to its channel, or unpins it. */
export function usePinMessage(message: Message) {
  const { mutate } = useOptimisticMessage(message, {
    mutationFn: (isPinned: boolean) => orpc.message.pin.set.call({ messageId: message.id, isPinned }),
    apply: (current, isPinned) => ({ ...current, pinnedAt: isPinned ? new Date() : null }),
    settle: (current, { pinnedAt }) => ({ ...current, pinnedAt }),
  });

  return () => mutate(message.pinnedAt === null);
}
