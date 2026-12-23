"use client";

import { useQueryClient } from "@tanstack/react-query";
import { createContext, type ReactNode, useContext, useEffect, useMemo, useRef, useState } from "react";
import { startTyping, stopTyping, type Typist, TYPING_INTERVAL_MS } from "@/features/message/lib/typing";
import { useRealtimeRoom } from "@/features/realtime/hooks/use-realtime-room";
import { orpc } from "@/lib/orpc";
import { addMessage, refreshPins, setMessage, updateMessage } from "@/lib/query/message-cache";
import { messageListInfiniteKey } from "@/lib/query/message-keys";

type TypingContextValue = {
  typists: Typist[];
  /** Tells the channel that the user is typing. Safe to call on every change. */
  notifyTyping: (threadId: string | null) => void;
};

const TypingContext = createContext<TypingContextValue | null>(null);

/** Applies other people's messages, replies and reactions to the cache, and tracks who is typing. */
export function ChannelRealtimeProvider({ channelId, children }: { channelId: string; children: ReactNode }) {
  const queryClient = useQueryClient();
  const [typists, setTypists] = useState<Typist[]>([]);
  const lastNotified = useRef({ threadId: null as string | null, at: 0 });

  const { send } = useRealtimeRoom(
    { type: "channel", channelId },
    {
      onConnect() {
        // Covers anything sent between loading the messages and connecting.
        void queryClient.invalidateQueries({ queryKey: messageListInfiniteKey(channelId) });
        void queryClient.invalidateQueries({ queryKey: orpc.message.thread.list.key() });
        refreshPins(queryClient, channelId);
      },

      onEvent(event) {
        switch (event.type) {
          case "message:created": {
            const { message } = event.payload;

            addMessage(queryClient, message);
            setTypists((current) => stopTyping(current, { userId: message.author.id, threadId: message.threadId }));
            break;
          }

          case "message:updated":
            setMessage(queryClient, event.payload.message);
            // It may have been pinned, unpinned, or changed while pinned.
            refreshPins(queryClient, channelId);
            break;

          case "reaction:updated": {
            const { messageId, threadId, reactions } = event.payload;

            updateMessage(queryClient, { id: messageId, channelId, threadId }, (message) => ({
              ...message,
              reactions,
            }));
            break;
          }

          case "typing:started":
            setTypists((current) => startTyping(current, event.payload, Date.now()));
            break;
        }
      },
    }
  );

  useEffect(() => {
    if (typists.length === 0) return;

    const next = Math.min(...typists.map(({ expiresAt }) => expiresAt));
    const timeout = setTimeout(
      () => setTypists((current) => current.filter(({ expiresAt }) => expiresAt > next)),
      next - Date.now()
    );

    return () => clearTimeout(timeout);
  }, [typists]);

  const value = useMemo(
    () => ({
      typists,
      notifyTyping: (threadId: string | null) => {
        const now = Date.now();
        const last = lastNotified.current;

        if (last.threadId === threadId && now - last.at < TYPING_INTERVAL_MS) return;

        lastNotified.current = { threadId, at: now };
        send({ type: "typing", threadId });
      },
    }),
    [typists, send]
  );

  return <TypingContext.Provider value={value}>{children}</TypingContext.Provider>;
}

export function useTyping() {
  const context = useContext(TypingContext);

  if (!context) throw new Error("useTyping must be used within a ChannelRealtimeProvider");

  return context;
}
