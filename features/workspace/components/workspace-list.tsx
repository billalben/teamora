"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { getIdentityColor } from "@/lib/identity-color";
import { orpc } from "@/lib/orpc";
import { cn } from "@/lib/utils";

export function WorkspaceList({ orientation = "vertical" }: { orientation?: "vertical" | "horizontal" }) {
  const { workspaceId } = useParams<{ workspaceId?: string }>();
  const { data: workspaces } = useQuery(orpc.workspace.list.queryOptions());
  const isHorizontal = orientation === "horizontal";

  return (
    <nav aria-label="Workspaces" className={cn("flex gap-2", isHorizontal ? "items-center" : "flex-col")}>
      {workspaces?.map((workspace) => {
        const isActive = workspace.id === workspaceId;

        return (
          <Tooltip key={workspace.id}>
            <TooltipTrigger
              id={`workspace-tooltip-${orientation}-${workspace.id}`}
              render={
                <Link
                  href={`/workspace/${workspace.id}`}
                  aria-label={workspace.name}
                  aria-current={isActive ? "true" : undefined}
                  className={cn(
                    "flex size-12 shrink-0 items-center justify-center rounded-xl text-sm font-semibold text-white transition-all duration-200 hover:rounded-lg focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                    getIdentityColor(workspace.id),
                    isActive && "rounded-lg ring-2 ring-foreground/60 ring-offset-2 ring-offset-secondary"
                  )}
                />
              }
            >
              {workspace.name.charAt(0).toUpperCase()}
            </TooltipTrigger>

            <TooltipContent side={isHorizontal ? "bottom" : "right"}>{workspace.name}</TooltipContent>
          </Tooltip>
        );
      })}
    </nav>
  );
}
