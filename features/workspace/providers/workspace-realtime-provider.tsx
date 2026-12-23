"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import usePartySocket from "partysocket/react";
import { createContext, type ReactNode, useContext, useMemo, useState } from "react";
import { useCurrentUser } from "@/features/auth/providers/current-user-provider";
import { env } from "@/lib/env";
import { orpc } from "@/lib/orpc";
import { PresenceMessageSchema, type RealtimeEvent, RealtimeEventSchema } from "@/schemas/realtime";
import type { PublicUser } from "@/schemas/user";

type WorkspaceRealtimeContextValue = {
  onlineUserIds: ReadonlySet<string>;
  sendEvent: (event: RealtimeEvent) => void;
};

const WorkspaceRealtimeContext = createContext<WorkspaceRealtimeContextValue | null>(null);

type WorkspaceRealtimeProviderProps = {
  workspaceId: string;
  children: ReactNode;
};

/**
 * One connection per workspace, for online presence and for changes to its
 * members and channels. Events only say what changed; the data is refetched,
 * so everyone sees what the server allows them to see.
 */
export function WorkspaceRealtimeProvider({ workspaceId, children }: WorkspaceRealtimeProviderProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { id, name, image } = useCurrentUser();
  const [onlineUserIds, setOnlineUserIds] = useState<ReadonlySet<string>>(new Set());

  const refreshWorkspaces = () => queryClient.invalidateQueries({ queryKey: orpc.workspace.list.key() });
  const refreshMembers = () => queryClient.invalidateQueries({ queryKey: orpc.workspace.member.key() });
  const refreshChannels = () => {
    void queryClient.invalidateQueries({ queryKey: orpc.channel.list.key() });
    void queryClient.invalidateQueries({ queryKey: orpc.channel.get.key() });
  };

  const exitWorkspace = () => {
    void refreshWorkspaces();
    router.replace("/workspace");
  };

  const handlePresence = (users: PublicUser[]) => {
    setOnlineUserIds(new Set(users.map((user) => user.id)));

    // Someone we don't know is online, so they have just joined.
    const members = queryClient.getQueryData(orpc.workspace.member.list.queryKey({ input: { workspaceId } }));

    if (members && users.some((user) => !members.some((member) => member.id === user.id))) {
      void refreshMembers();
    }
  };

  const handleEvent = (event: RealtimeEvent) => {
    switch (event.type) {
      case "member:left":
      case "member:removed":
        if (event.payload.userId === id) {
          exitWorkspace();
        } else {
          void refreshMembers();
        }
        break;

      case "member:joined":
        void refreshMembers();
        break;

      case "member:updated":
        void refreshMembers();
        if (event.payload.userId === id) {
          void refreshWorkspaces();
          refreshChannels();
        }
        break;

      case "workspace:updated":
        void refreshWorkspaces();
        break;

      case "workspace:deleted":
        exitWorkspace();
        break;

      case "channel:created":
      case "channel:updated":
      case "channel:deleted":
      case "channel:access:changed":
        refreshChannels();
        break;
    }
  };

  const socket = usePartySocket({
    host: env.NEXT_PUBLIC_PARTYKIT_HOST,
    room: `workspace-${workspaceId}`,
    party: "chat",

    onOpen() {
      socket.send(JSON.stringify({ type: "add-user", payload: { id, name, image } }));
    },

    onMessage({ data }) {
      const message = parseJson(data);
      const presence = PresenceMessageSchema.safeParse(message);

      if (presence.success) {
        if (presence.data.type === "presence") handlePresence(presence.data.payload.users);
        return;
      }

      const event = RealtimeEventSchema.safeParse(message);

      if (event.success) handleEvent(event.data);
    },
  });

  const value = useMemo<WorkspaceRealtimeContextValue>(
    () => ({ onlineUserIds, sendEvent: (event) => socket.send(JSON.stringify(event)) }),
    [onlineUserIds, socket]
  );

  return <WorkspaceRealtimeContext.Provider value={value}>{children}</WorkspaceRealtimeContext.Provider>;
}

function parseJson(data: string): unknown {
  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
}

export function useWorkspaceRealtime(): WorkspaceRealtimeContextValue {
  const context = useContext(WorkspaceRealtimeContext);

  if (!context) {
    throw new Error("useWorkspaceRealtime must be used within a WorkspaceRealtimeProvider");
  }

  return context;
}
