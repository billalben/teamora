"use client";

import { useQueryClient } from "@tanstack/react-query";
import usePartySocket from "partysocket/react";
import { createContext, type ReactNode, useContext, useMemo } from "react";
import { env } from "@/lib/env";
import { addMessage, setMessage, updateMessage } from "@/lib/query/message-cache";
import { type RealtimeEvent, RealtimeEventSchema } from "@/schemas/realtime";

type ChannelRealtimeContextValue = {
  sendEvent: (event: RealtimeEvent) => void;
};

const ChannelRealtimeContext = createContext<ChannelRealtimeContextValue | null>(null);

export function ChannelRealtimeProvider({ channelId, children }: { channelId: string; children: ReactNode }) {
  const queryClient = useQueryClient();

  const socket = usePartySocket({
    host: env.NEXT_PUBLIC_PARTYKIT_HOST,
    room: `channel-${channelId}`,
    party: "chat",

    onMessage({ data }) {
      const event = parseEvent(data);

      switch (event?.type) {
        case "message:created":
          addMessage(queryClient, event.payload.message);
          break;

        case "message:updated":
        case "message:deleted":
        case "message:restored":
          setMessage(queryClient, event.payload.message);
          break;

        case "reaction:updated": {
          const { messageId, threadId, reactions } = event.payload;

          updateMessage(queryClient, { id: messageId, channelId, threadId }, (message) => ({ ...message, reactions }));
          break;
        }
      }
    },
  });

  const value = useMemo<ChannelRealtimeContextValue>(
    () => ({ sendEvent: (event) => socket.send(JSON.stringify(event)) }),
    [socket]
  );

  return <ChannelRealtimeContext.Provider value={value}>{children}</ChannelRealtimeContext.Provider>;
}

function parseEvent(data: string): RealtimeEvent | null {
  try {
    return RealtimeEventSchema.safeParse(JSON.parse(data)).data ?? null;
  } catch {
    return null;
  }
}

export function useChannelRealtime(): ChannelRealtimeContextValue {
  const context = useContext(ChannelRealtimeContext);

  if (!context) {
    throw new Error("useChannelRealtime must be used within a ChannelRealtimeProvider");
  }

  return context;
}
