"use client";

import { useQuery } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { orpc } from "@/lib/orpc";
import { isWorkspaceAdmin } from "@/schemas/member";

/** The workspace in the URL, and what the user may do in it. */
export function useCurrentWorkspace() {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const { data: workspaces } = useQuery(orpc.workspace.list.queryOptions());
  const workspace = workspaces?.find(({ id }) => id === workspaceId);

  return {
    workspaceId,
    name: workspace?.name ?? "",
    role: workspace?.role,
    isAdmin: isWorkspaceAdmin(workspace?.role),
  };
}
