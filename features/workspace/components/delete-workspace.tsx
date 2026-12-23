"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useWorkspaceRealtime } from "@/features/workspace/providers/workspace-realtime-provider";
import { orpc } from "@/lib/orpc";

type DeleteWorkspaceProps = {
  workspaceId: string;
  name: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function DeleteWorkspace({ workspaceId, name, open, onOpenChange }: DeleteWorkspaceProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { sendEvent } = useWorkspaceRealtime();
  const [confirmation, setConfirmation] = useState("");

  const deletion = useMutation(
    orpc.workspace.delete.mutationOptions({
      onSuccess: () => {
        sendEvent({ type: "workspace:deleted" });
        void queryClient.invalidateQueries({ queryKey: orpc.workspace.list.key() });
        router.replace("/workspace");
      },
      onError: (error) => toast.error(error.message),
    })
  );

  const isBusy = deletion.isPending || deletion.isSuccess;

  const handleOpenChange = (next: boolean) => {
    if (isBusy) return;

    setConfirmation("");
    onOpenChange(next);
  };

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete {name}?</AlertDialogTitle>
          <AlertDialogDescription>
            This permanently deletes every channel and message for all members. It cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <Field>
          <FieldLabel htmlFor="delete-workspace-confirmation">Type “{name}” to confirm</FieldLabel>
          <Input
            id="delete-workspace-confirmation"
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            autoComplete="off"
            disabled={isBusy}
          />
        </Field>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isBusy}>Cancel</AlertDialogCancel>
          <Button
            variant="destructive"
            disabled={confirmation.trim() !== name || isBusy}
            onClick={() => deletion.mutate({ workspaceId })}
          >
            {isBusy ? "Deleting…" : "Delete workspace"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
