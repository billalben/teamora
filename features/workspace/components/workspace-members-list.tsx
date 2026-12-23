"use client";

import { useQuery } from "@tanstack/react-query";
import { UserAvatar } from "@/components/user-avatar";
import { useCurrentWorkspace } from "@/features/workspace/hooks/use-current-workspace";
import { useWorkspaceRealtime } from "@/features/workspace/providers/workspace-realtime-provider";
import { orpc } from "@/lib/orpc";
import { OnlineStatus } from "./member/online-status";

export function WorkspaceMembersList() {
  const { workspaceId } = useCurrentWorkspace();
  const { data: members } = useQuery(orpc.workspace.member.list.queryOptions({ input: { workspaceId } }));
  const { onlineUserIds } = useWorkspaceRealtime();

  return (
    <ul className="max-h-64 space-y-1 overflow-y-auto py-1">
      {members?.map((member) => (
        <li key={member.id} className="flex items-center gap-3 rounded-md px-2 py-1">
          <UserAvatar user={member}>
            <OnlineStatus isOnline={onlineUserIds.has(member.id)} />
          </UserAvatar>

          <p className="min-w-0 flex-1 truncate text-sm">
            {member.name}
            {onlineUserIds.has(member.id) && <span className="sr-only"> (online)</span>}
          </p>
        </li>
      ))}
    </ul>
  );
}
