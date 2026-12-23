"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

const THRESHOLD_PX = 80;

type StickToBottomOptions = {
  firstId?: string;
  lastId?: string;
  /** Goes to the end when this changes, wherever the reader is. */
  followId?: string;
};

/**
 * Keeps a message list at its end while the reader is there, and in place when
 * older messages are added above.
 */
export function useStickToBottom({ firstId, lastId, followId }: StickToBottomOptions) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const isPinnedRef = useRef(true);
  const previousRef = useRef<{ firstId?: string; followId?: string; height: number }>({ height: 0 });
  const [isAtBottom, setIsAtBottom] = useState(true);
  const [lastSeenId, setLastSeenId] = useState<string>();

  const scrollToBottom = (behavior: ScrollBehavior = "auto") => {
    isPinnedRef.current = true;
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior });
  };

  /** Stops following new content, before scrolling to a particular message. */
  const release = () => {
    isPinnedRef.current = false;
  };

  const handleScroll = () => {
    const element = scrollRef.current;
    if (!element) return;

    // The content just changed size, such as when a thread opens next to it. The
    // observer below is about to follow it: this isn't the reader scrolling away.
    if (isPinnedRef.current && element.scrollHeight !== previousRef.current.height) return;

    const atBottom = element.scrollHeight - element.scrollTop - element.clientHeight <= THRESHOLD_PX;

    isPinnedRef.current = atBottom;

    if (atBottom !== isAtBottom) {
      setIsAtBottom(atBottom);
      if (!atBottom) setLastSeenId(lastId);
    }
  };

  useLayoutEffect(() => {
    const element = scrollRef.current;
    if (!element) return;

    const previous = previousRef.current;

    if (followId && followId !== previous.followId) isPinnedRef.current = true;

    if (isPinnedRef.current) {
      element.scrollTop = element.scrollHeight;
    } else if (previous.firstId && previous.firstId !== firstId) {
      element.scrollTop += element.scrollHeight - previous.height;
    }

    previousRef.current = { firstId, followId: followId ?? previous.followId, height: element.scrollHeight };
  }, [firstId, lastId, followId]);

  // Images and reactions change the height after the messages are in place.
  useEffect(() => {
    const element = scrollRef.current;
    const content = contentRef.current;
    if (!element || !content) return;

    const observer = new ResizeObserver(() => {
      if (isPinnedRef.current) element.scrollTop = element.scrollHeight;
      previousRef.current.height = element.scrollHeight;
    });

    observer.observe(content);
    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  return {
    scrollRef,
    contentRef,
    handleScroll,
    scrollToBottom,
    release,
    isAtBottom,
    hasUnseen: !isAtBottom && lastId !== lastSeenId,
  };
}
