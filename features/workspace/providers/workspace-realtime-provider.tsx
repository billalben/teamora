"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { createContext, type ReactNode, useContext, useState } from "react";
import { useCurrentUser } from "@/features/auth/providers/current-user-provider";
import { useRealtimeRoom } from "@/features/realtime/hooks/use-realtime-room";
import { orpc } from "@/lib/orpc";
import { countMessage, refreshUnread, updateChannelUnread } from "@/lib/query/unread-cache";

const OnlineUsersContext = createContext<ReadonlySet<string> | null>(null);

type WorkspaceRealtimeProviderProps = {
  workspaceId: string;
  children: ReactNode;
};

/** Keeps the workspace, its members and its channels current, and tracks who is online. */
export function WorkspaceRealtimeProvider({ workspaceId, children }: WorkspaceRealtimeProviderProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const currentUser = useCurrentUser();
  const [onlineUserIds, setOnlineUserIds] = useState<ReadonlySet<string>>(new Set());

  const refreshWorkspaces = () => queryClient.invalidateQueries({ queryKey: orpc.workspace.list.key() });
  const refreshMembers = () => queryClient.invalidateQueries({ queryKey: orpc.workspace.member.key() });
  const refreshChannels = () => {
    void queryClient.invalidateQueries({ queryKey: orpc.channel.list.key() });
    void queryClient.invalidateQueries({ queryKey: orpc.channel.get.key() });
    void queryClient.invalidateQueries({ queryKey: orpc.channel.audience.key() });
    refreshUnread(queryClient);
  };

  const exitWorkspace = () => {
    void refreshWorkspaces();
    router.replace("/workspace");
  };

  useRealtimeRoom(
    { type: "workspace", workspaceId },
    {
      onConnect({ isFirst }) {
        // Covers anything sent between loading the page and connecting.
        refreshUnread(queryClient);
        if (isFirst) return;

        void refreshWorkspaces();
        void refreshMembers();
        refreshChannels();
      },

      onEvent(event) {
        switch (event.type) {
          case "presence:updated":
            setOnlineUserIds(new Set(event.payload.userIds));
            break;

          case "members:changed":
            void refreshMembers();
            void queryClient.invalidateQueries({ queryKey: orpc.channel.audience.key() });
            // The user's own role decides what they see and may do.
            if (event.payload.userId === currentUser.id) {
              void refreshWorkspaces();
              refreshChannels();
            }
            break;

          case "member:removed":
            if (event.payload.userId === currentUser.id) {
              exitWorkspace();
            } else {
              void refreshMembers();
              void queryClient.invalidateQueries({ queryKey: orpc.channel.audience.key() });
            }
            break;

          case "workspace:updated":
            void refreshWorkspaces();
            break;

          case "workspace:deleted":
            exitWorkspace();
            break;

          case "channels:changed":
            refreshChannels();
            break;

          case "message:posted": {
            const { channelId, authorId, createdAt } = event.payload;

            if (authorId !== currentUser.id) {
              updateChannelUnread(queryClient, { workspaceId, channelId }, (unread) => countMessage(unread, createdAt));
            }
            break;
          }

          case "unread:changed":
            refreshUnread(queryClient);
            break;
        }
      },
    }
  );

  return <OnlineUsersContext.Provider value={onlineUserIds}>{children}</OnlineUsersContext.Provider>;
}

export function useOnlineUserIds() {
  const onlineUserIds = useContext(OnlineUsersContext);

  if (!onlineUserIds) {
    throw new Error("useOnlineUserIds must be used within a WorkspaceRealtimeProvider");
  }

  return onlineUserIds;
}
