"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { FormTextField } from "@/components/form-text-field";
import { Button } from "@/components/ui/button";
import { FieldError, FieldGroup } from "@/components/ui/field";
import { orpc } from "@/lib/orpc";
import { workspaceSchema, type WorkspaceSchemaType } from "@/schemas/workspace";

export function CreateWorkspaceForm({ id, onCreated }: { id: string; onCreated?: () => void }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const form = useForm<WorkspaceSchemaType>({ resolver: zodResolver(workspaceSchema), defaultValues: { name: "" } });

  const { mutate, isPending, error } = useMutation(
    orpc.workspace.create.mutationOptions({
      onSuccess: async (workspace) => {
        await queryClient.invalidateQueries({ queryKey: orpc.workspace.list.key() });
        router.push(`/workspace/${workspace.id}`);
        onCreated?.();
      },
    })
  );

  return (
    <form id={id} onSubmit={form.handleSubmit((values) => mutate(values))} noValidate>
      <FieldGroup>
        <FormTextField
          control={form.control}
          name="name"
          label="Workspace name"
          placeholder="Acme"
          autoComplete="organization"
          disabled={isPending}
        />

        {error && <FieldError errors={[error]} />}

        <Button type="submit" disabled={isPending}>
          {isPending ? "Creating…" : "Create workspace"}
        </Button>
      </FieldGroup>
    </form>
  );
}
