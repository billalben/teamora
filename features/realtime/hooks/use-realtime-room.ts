"use client";

import { ORPCError } from "@orpc/client";
import usePartySocket from "partysocket/react";
import { useCallback, useRef } from "react";
import { env } from "@/lib/env";
import { orpc } from "@/lib/orpc";
import { realtimeClientId } from "@/lib/realtime/client-id";
import { channelRoom, REALTIME_PARTY, workspaceRoom } from "@/lib/realtime/rooms";
import {
  ACCESS_REVOKED_CODE,
  type JoinRoom,
  type RealtimeEvent,
  realtimeEventSchema,
  type TypingMessage,
} from "@/schemas/realtime";

type UseRealtimeRoomOptions = {
  onEvent: (event: RealtimeEvent) => void;
  /** Runs on every connection. Refetch here: events sent while offline are lost. */
  onConnect: (connection: { isFirst: boolean }) => void;
};

/** Listens to a room for as long as the user may, renewing the access token on each connection. */
export function useRealtimeRoom(target: JoinRoom, { onEvent, onConnect }: UseRealtimeRoomOptions) {
  const room = target.type === "channel" ? channelRoom(target.channelId) : workspaceRoom(target.workspaceId);
  const connectedRoom = useRef<string | null>(null);

  const socket = usePartySocket({
    host: env.NEXT_PUBLIC_PARTYKIT_HOST,
    party: REALTIME_PARTY,
    room,

    query: async () => {
      try {
        const { token } = await orpc.realtime.token.call(target);

        return { token, clientId: realtimeClientId };
      } catch (error) {
        // Retrying only helps when the failure is temporary.
        if (error instanceof ORPCError && (error.status === 404 || error.status === 401)) socket.close();

        throw error;
      }
    },

    onOpen() {
      onConnect({ isFirst: connectedRoom.current !== room });
      connectedRoom.current = room;
    },

    onClose({ code }) {
      if (code === ACCESS_REVOKED_CODE) socket.close();
    },

    onMessage({ data }) {
      const event = parseEvent(data);

      if (event) onEvent(event);
    },
  });

  /** Dropped while offline: by the time the socket is back, it is out of date. */
  const send = useCallback(
    (message: TypingMessage) => {
      if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
    },
    [socket]
  );

  return { send };
}

function parseEvent(data: string): RealtimeEvent | null {
  try {
    return realtimeEventSchema.safeParse(JSON.parse(data)).data ?? null;
  } catch {
    return null;
  }
}
