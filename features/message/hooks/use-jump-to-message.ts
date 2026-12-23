"use client";

import { useSearchParams } from "next/navigation";
import { type RefObject, useEffect, useEffectEvent } from "react";
import { toast } from "sonner";
import { MESSAGE_PARAM } from "@/features/message/lib/message-link";

type JumpToMessageOptions = {
  containerRef: RefObject<HTMLElement | null>;
  messages: { id: string }[];
  isEnabled: boolean;
  /** Loads older messages. Absent when there are none left. */
  loadMore?: () => void;
  isLoading: boolean;
  onJump: () => void;
};

/** Opens the message named in the URL, loading older pages until it turns up. */
export function useJumpToMessage({
  containerRef,
  messages,
  isEnabled,
  loadMore,
  isLoading,
  onJump,
}: JumpToMessageOptions) {
  const targetId = useSearchParams().get(MESSAGE_PARAM);

  const jump = useEffectEvent((messageId: string) => {
    if (messages.some(({ id }) => id === messageId)) {
      const row = containerRef.current?.querySelector<HTMLElement>(`[data-message-id="${CSS.escape(messageId)}"]`);

      onJump();
      row?.scrollIntoView({ block: "center" });
      row?.focus({ preventScroll: true });
      row?.animate([{ backgroundColor: "var(--accent)" }, { backgroundColor: "transparent" }], {
        duration: 2500,
        easing: "ease-in",
      });
    } else if (loadMore) {
      loadMore();
      return;
    } else {
      toast.error("We couldn't find that message.");
    }

    // Done: a refresh should open the channel as usual.
    const url = new URL(window.location.href);
    url.searchParams.delete(MESSAGE_PARAM);
    window.history.replaceState(null, "", url);
  });

  useEffect(() => {
    if (targetId && isEnabled && !isLoading) jump(targetId);
  }, [targetId, isEnabled, isLoading, messages]);
}
