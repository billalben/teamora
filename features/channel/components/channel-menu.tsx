"use client";

import { ChevronDownIcon, LogOutIcon, PencilIcon, Trash2Icon, UsersIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { DeleteChannel } from "./delete-channel";
import { EditChannel } from "./edit-channel";
import { LeaveChannel } from "./leave-channel";
import { ManageChannelMembers } from "./manage-channel-members";

type ChannelMenuProps = {
  channelId: string;
  channelName: string;
  isAdmin: boolean;
};

/** The channel's name, opening everything that can be done to the channel. */
export function ChannelMenu({ channelId, channelName, isAdmin }: ChannelMenuProps) {
  const [dialog, setDialog] = useState<"members" | "edit" | "delete" | "leave" | null>(null);

  const dialogProps = (name: NonNullable<typeof dialog>) => ({
    channelId,
    channelName,
    open: dialog === name,
    onOpenChange: (open: boolean) => setDialog(open ? name : null),
  });

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button variant="ghost" className="min-w-0 shrink gap-1 px-2 text-base font-semibold">
              <span className="truncate"># {channelName}</span>
              <ChevronDownIcon aria-hidden className="text-muted-foreground" />
              <span className="sr-only">, channel options</span>
            </Button>
          }
        />

        <DropdownMenuContent align="start" className="w-52">
          {isAdmin ? (
            <>
              <DropdownMenuItem onClick={() => setDialog("members")}>
                <UsersIcon />
                Manage members
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setDialog("edit")}>
                <PencilIcon />
                Rename channel
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onClick={() => setDialog("delete")}>
                <Trash2Icon />
                Delete channel
              </DropdownMenuItem>
            </>
          ) : (
            <DropdownMenuItem variant="destructive" onClick={() => setDialog("leave")}>
              <LogOutIcon />
              Leave channel
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {isAdmin ? (
        <>
          <ManageChannelMembers {...dialogProps("members")} />
          <EditChannel {...dialogProps("edit")} />
          <DeleteChannel {...dialogProps("delete")} />
        </>
      ) : (
        <LeaveChannel {...dialogProps("leave")} />
      )}
    </>
  );
}
