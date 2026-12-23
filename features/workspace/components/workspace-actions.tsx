"use client";

import { LogOutIcon, MoreHorizontalIcon, PencilIcon, TrashIcon, UserPlusIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { InviteMember } from "@/features/workspace/components/member/invite-member";
import { useCurrentWorkspace } from "@/features/workspace/hooks/use-current-workspace";
import { DeleteWorkspace } from "./delete-workspace";
import { LeaveWorkspace } from "./leave-workspace";
import { RenameWorkspace } from "./rename-workspace";

type DialogName = "invite" | "rename" | "delete" | "leave";

export function WorkspaceActions() {
  const { workspaceId, name, role, isAdmin } = useCurrentWorkspace();
  const [openDialog, setOpenDialog] = useState<DialogName | null>(null);

  const dialogProps = (dialog: DialogName) => ({
    workspaceId,
    name,
    open: openDialog === dialog,
    onOpenChange: (open: boolean) => setOpenDialog(open ? dialog : null),
  });

  // The owner can't leave their workspace behind, so they delete it instead.
  const isOwner = role === "owner";

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button variant="ghost" size="icon" className="size-8" aria-label="Workspace actions">
              <MoreHorizontalIcon className="size-4" />
            </Button>
          }
        />

        <DropdownMenuContent align="end" className="w-52">
          {isAdmin && (
            <>
              <DropdownMenuItem onClick={() => setOpenDialog("invite")}>
                <UserPlusIcon />
                Invite teammate
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setOpenDialog("rename")}>
                <PencilIcon />
                Rename workspace
              </DropdownMenuItem>
              <DropdownMenuSeparator />
            </>
          )}

          {isOwner ? (
            <DropdownMenuItem variant="destructive" onClick={() => setOpenDialog("delete")}>
              <TrashIcon />
              Delete workspace
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem variant="destructive" onClick={() => setOpenDialog("leave")}>
              <LogOutIcon />
              Leave workspace
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {isAdmin && (
        <>
          <InviteMember {...dialogProps("invite")} />
          <RenameWorkspace {...dialogProps("rename")} />
        </>
      )}
      {isOwner ? <DeleteWorkspace {...dialogProps("delete")} /> : <LeaveWorkspace {...dialogProps("leave")} />}
    </>
  );
}
