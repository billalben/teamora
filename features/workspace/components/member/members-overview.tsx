"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SearchIcon, UsersIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useCurrentUser } from "@/features/auth/providers/current-user-provider";
import { useCurrentWorkspace } from "@/features/workspace/hooks/use-current-workspace";
import { useWorkspaceRealtime } from "@/features/workspace/providers/workspace-realtime-provider";
import { orpc } from "@/lib/orpc";
import type { WorkspaceMember } from "@/schemas/member";
import { MemberActivityFeed } from "./member-activity-feed";
import { MemberItem } from "./member-item";
import { PendingInvitations } from "./pending-invitations";

export function MembersOverview() {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [memberToRemove, setMemberToRemove] = useState<WorkspaceMember | null>(null);

  const queryClient = useQueryClient();
  const currentUser = useCurrentUser();
  const { workspaceId, isAdmin } = useCurrentWorkspace();
  const { onlineUserIds, sendEvent } = useWorkspaceRealtime();

  const { data: members, isError } = useQuery(orpc.workspace.member.list.queryOptions({ input: { workspaceId } }));
  const { data: activities } = useQuery(
    orpc.workspace.member.activity.queryOptions({ input: { workspaceId }, enabled: isOpen })
  );

  const refreshMembers = () => queryClient.invalidateQueries({ queryKey: orpc.workspace.member.key() });

  const roleMutation = useMutation(
    orpc.workspace.member.updateRole.mutationOptions({
      onSuccess: (_data, { userId }) => {
        sendEvent({ type: "member:updated", payload: { userId } });
        void refreshMembers();
      },
      onError: (error) => toast.error(error.message),
    })
  );

  const removeMutation = useMutation(
    orpc.workspace.member.remove.mutationOptions({
      onSuccess: (_data, { userId }) => {
        sendEvent({ type: "member:removed", payload: { userId } });
        void refreshMembers();
      },
      onError: (error) => toast.error(error.message),
      onSettled: () => setMemberToRemove(null),
    })
  );

  const term = search.trim().toLowerCase();
  const visibleMembers = members?.filter(
    ({ name, email }) => name.toLowerCase().includes(term) || email.toLowerCase().includes(term)
  );

  return (
    <>
      <Popover
        open={isOpen}
        onOpenChange={(open) => {
          setIsOpen(open);
          setSearch("");
        }}
      >
        <PopoverTrigger
          render={
            <Button variant="ghost" size="icon" className="size-8" aria-label="Workspace members">
              <UsersIcon className="size-4" />
            </Button>
          }
        />

        <PopoverContent align="end" className="w-xs gap-0 p-0">
          <div className="space-y-3 border-b p-4">
            <h3 className="text-sm font-semibold">Members{members && ` (${members.length})`}</h3>

            <div className="relative">
              <SearchIcon className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="h-8 pl-9"
                placeholder="Search members"
                aria-label="Search members"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
          </div>

          {isError ? (
            <p className="p-4 text-sm text-muted-foreground">We couldn&apos;t load the members.</p>
          ) : (
            <ul className="max-h-64 overflow-y-auto py-1">
              {visibleMembers?.map((member) => (
                <MemberItem
                  key={member.id}
                  member={member}
                  isOnline={onlineUserIds.has(member.id)}
                  canManage={isAdmin && member.role !== "owner" && member.id !== currentUser.id}
                  onChangeRole={({ id }, role) => roleMutation.mutate({ workspaceId, userId: id, role })}
                  onRemove={setMemberToRemove}
                />
              ))}
              {visibleMembers?.length === 0 && (
                <li className="px-4 py-2 text-sm text-muted-foreground">No members match your search.</li>
              )}
            </ul>
          )}

          {isAdmin && <PendingInvitations workspaceId={workspaceId} />}

          <section className="border-t">
            <h3 className="px-4 py-2 text-sm font-semibold">Recent activity</h3>
            <MemberActivityFeed activities={activities ?? []} />
          </section>
        </PopoverContent>
      </Popover>

      <AlertDialog
        open={memberToRemove !== null}
        onOpenChange={(open) => {
          if (!open && !removeMutation.isPending) setMemberToRemove(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {memberToRemove?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              They will lose access to this workspace and its channels. Their messages stay.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel disabled={removeMutation.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => memberToRemove && removeMutation.mutate({ workspaceId, userId: memberToRemove.id })}
              disabled={removeMutation.isPending}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {removeMutation.isPending ? "Removing…" : "Remove member"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
