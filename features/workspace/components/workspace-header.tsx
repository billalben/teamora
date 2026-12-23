"use client";

import { MembersOverview } from "@/features/workspace/components/member/members-overview";
import { useCurrentWorkspace } from "@/features/workspace/hooks/use-current-workspace";
import { WorkspaceActions } from "./workspace-actions";

export function WorkspaceHeader() {
  const { name } = useCurrentWorkspace();

  return (
    <div className="flex w-full min-w-0 items-center justify-between gap-2">
      <h2 className="truncate text-lg font-semibold">{name}</h2>

      <div className="flex shrink-0 items-center gap-1">
        <MembersOverview />
        <WorkspaceActions />
      </div>
    </div>
  );
}
