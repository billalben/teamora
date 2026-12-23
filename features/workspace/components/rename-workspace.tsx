"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { FormTextField } from "@/components/form-text-field";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FieldError, FieldGroup } from "@/components/ui/field";
import { useWorkspaceRealtime } from "@/features/workspace/providers/workspace-realtime-provider";
import { orpc } from "@/lib/orpc";
import { workspaceSchema, type WorkspaceSchemaType } from "@/schemas/workspace";

type RenameWorkspaceProps = {
  workspaceId: string;
  name: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function RenameWorkspace({ workspaceId, name, open, onOpenChange }: RenameWorkspaceProps) {
  const queryClient = useQueryClient();
  const { sendEvent } = useWorkspaceRealtime();
  const form = useForm<WorkspaceSchemaType>({ resolver: zodResolver(workspaceSchema), values: { name } });

  const rename = useMutation(
    orpc.workspace.update.mutationOptions({
      onSuccess: async () => {
        sendEvent({ type: "workspace:updated" });
        await queryClient.invalidateQueries({ queryKey: orpc.workspace.list.key() });
        onOpenChange(false);
      },
    })
  );

  const handleOpenChange = (next: boolean) => {
    if (rename.isPending) return;

    form.reset({ name });
    rename.reset();
    onOpenChange(next);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Rename workspace</DialogTitle>
          <DialogDescription>Everyone in the workspace sees the new name.</DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit((values) => rename.mutate({ workspaceId, ...values }))} noValidate>
          <FieldGroup>
            <FormTextField
              control={form.control}
              name="name"
              label="Workspace name"
              autoComplete="off"
              disabled={rename.isPending}
            />
            {rename.error && <FieldError errors={[rename.error]} />}
            <Button type="submit" disabled={rename.isPending}>
              {rename.isPending ? "Saving…" : "Save"}
            </Button>
          </FieldGroup>
        </form>
      </DialogContent>
    </Dialog>
  );
}
