"use client";

import { useMutation } from "@tanstack/react-query";
import { FieldError } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { orpc } from "@/lib/orpc";

export function AcceptInvitation({ invitationId }: { invitationId: string }) {
  const { mutate, isPending, isSuccess, error } = useMutation(
    orpc.workspace.invitation.accept.mutationOptions({
      onSuccess: ({ workspaceId }) => window.location.assign(`/workspace/${workspaceId}`),
    })
  );

  return (
    <>
      {error && <FieldError errors={[error]} />}
      <Button onClick={() => mutate({ invitationId })} disabled={isPending || isSuccess}>
        {isPending || isSuccess ? "Joining…" : "Accept invitation"}
      </Button>
    </>
  );
}
