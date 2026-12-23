import "server-only";

import { headers } from "next/headers";
import { after } from "next/server";
import { PartySocket } from "partysocket";
import { env } from "@/lib/env";
import { CLIENT_ID_HEADER } from "@/lib/realtime/client-id";
import { channelRoom, REALTIME_PARTY, workspaceRoom } from "@/lib/realtime/rooms";
import type { RoomCommand } from "@/schemas/realtime";

const TIMEOUT_MS = 5_000;

/**
 * Tells a room about a change that is already saved. It runs after the response
 * and never fails the request: clients catch up when they next load or
 * reconnect, and the Worker regularly rechecks everyone's access.
 */
export async function notifyRoom(room: string, command: Pick<RoomCommand, "event" | "recipients" | "disconnect">) {
  const body: RoomCommand = {
    ...command,
    excludeClientId: (await headers()).get(CLIENT_ID_HEADER) ?? undefined,
    issuedAt: Date.now(),
  };

  after(async () => {
    try {
      const response = await PartySocket.fetch(
        { host: env.NEXT_PUBLIC_PARTYKIT_HOST, party: REALTIME_PARTY, room },
        {
          method: "POST",
          headers: { Authorization: `Bearer ${env.REALTIME_SECRET}`, "Content-Type": "application/json" },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(TIMEOUT_MS),
        }
      );

      if (!response.ok) throw new Error(`The realtime server answered ${response.status}.`);
    } catch (error) {
      console.error(`[realtime] failed to notify ${room}`, error);
    }
  });
}

/** Closes the live connections of people who can no longer use these channels. */
export async function disconnectFromChannels(channels: { id: string }[], disconnect: RoomCommand["disconnect"]) {
  await Promise.all(channels.map(({ id }) => notifyRoom(channelRoom(id), { disconnect })));
}

/** Tells these people that what they have left to read changed. Each fetches their own counts. */
export async function notifyUnreadChanged(workspaceId: string, recipients: string[]) {
  if (recipients.length === 0) return;

  await notifyRoom(workspaceRoom(workspaceId), { event: { type: "unread:changed" }, recipients });
}
