"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CopyIcon, XIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { copyInviteLink } from "@/features/workspace/lib/invite-link";
import { orpc } from "@/lib/orpc";

/** Only rendered for admins, since the links grant access. */
export function PendingInvitations({ workspaceId }: { workspaceId: string }) {
  const queryClient = useQueryClient();
  const { data: invitations } = useQuery(orpc.workspace.invitation.list.queryOptions({ input: { workspaceId } }));

  const cancelMutation = useMutation(
    orpc.workspace.invitation.cancel.mutationOptions({
      onSuccess: () => queryClient.invalidateQueries({ queryKey: orpc.workspace.invitation.key() }),
      onError: (error) => toast.error(error.message),
    })
  );

  if (!invitations?.length) return null;

  return (
    <section className="border-t">
      <h3 className="px-4 py-2 text-sm font-semibold">Pending invitations</h3>

      <ul className="max-h-32 overflow-y-auto pb-2">
        {invitations.map(({ id, email, role }) => (
          <li key={id} className="flex items-center gap-1 px-4 py-1">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm">{email}</p>
              <p className="text-xs text-muted-foreground capitalize">{role}</p>
            </div>

            <Button
              variant="ghost"
              size="icon"
              className="size-8"
              aria-label={`Copy invitation link for ${email}`}
              onClick={() => copyInviteLink(id)}
            >
              <CopyIcon className="size-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="size-8"
              aria-label={`Cancel invitation for ${email}`}
              disabled={cancelMutation.isPending}
              onClick={() => cancelMutation.mutate({ workspaceId, invitationId: id })}
            >
              <XIcon className="size-4" />
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
