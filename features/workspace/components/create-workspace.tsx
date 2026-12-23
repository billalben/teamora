"use client";

import React from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";

import { PlusIcon } from "lucide-react";

import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { workspaceSchema, type WorkspaceSchemaType } from "@/schemas/workspace";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { orpc } from "@/lib/orpc";
import { getWorkspaceSwitchHref } from "@/lib/workspace";
import { toast } from "sonner";
import { isDefinedError } from "@orpc/client";
import { UpgradeDialog } from "@/features/workspace/components/upgrade-dialog";

const triggerClassName =
  "size-12 rounded-xl border-2 border-dashed border-muted-foreground/50 text-muted-foreground hover:border-muted-foreground hover:rounded-lg transition-all duration-200";

export function CreateWorkspace({ idPrefix = "create-workspace" }: { idPrefix?: string }) {
  const [openDialog, setDialogOpen] = React.useState(false);
  const [openUpgrade, setOpenUpgrade] = React.useState(false);

  const queryClient = useQueryClient();

  const { data: plan } = useQuery(orpc.plan.get.queryOptions());

  const maxWorkspaces = plan?.limits.maxWorkspaces ?? null;
  const atWorkspaceLimit = maxWorkspaces !== null && (plan?.usage.workspaces ?? 0) >= maxWorkspaces;

  const form = useForm<WorkspaceSchemaType>({
    resolver: zodResolver(workspaceSchema),
    defaultValues: { name: "" },
  });

  const createWorkspaceMutation = useMutation(
    orpc.workspace.create.mutationOptions({
      onSuccess: (newWorkspace) => {
        toast.success(`Workspace "${newWorkspace.workspaceName}" created successfully!`);

        queryClient.invalidateQueries({ queryKey: orpc.workspace.list.queryKey() });

        queryClient.invalidateQueries({ queryKey: orpc.plan.get.queryKey() });

        form.reset();
        setDialogOpen(false);

        // Bind the Kinde session to the newly created workspace so the user lands inside it.
        window.location.assign(getWorkspaceSwitchHref(newWorkspace.orgCode));
      },
      onError: (error) => {
        if (isDefinedError(error)) {
          // Rate limits are surfaced globally by the QueryClient error handler.
          if (error.code === "RATE_LIMITER") return;

          if (error.code === "LIMIT_REACHED") {
            setDialogOpen(false);
            setOpenUpgrade(true);
            return;
          }

          if (error.code === "FORBIDDEN") {
            toast.error("You do not have permission to create a workspace.");
          } else {
            toast.error(error.message);
          }

          return;
        }

        toast.error("Failed to create workspace due to an unexpected error.");
      },
    })
  );

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen && createWorkspaceMutation.isPending) {
      // Prevent closing the dialog while mutation is in progress
      return;
    }

    setDialogOpen(isOpen);
  };

  const onSubmit = (data: WorkspaceSchemaType) => {
    createWorkspaceMutation.mutate(data);
  };

  return (
    <>
      {/* disabled dialog close when mutation is in progress */}
      <Dialog open={openDialog && !openUpgrade} onOpenChange={handleOpenChange}>
        <Tooltip>
          <TooltipTrigger
            id={`${idPrefix}-trigger`}
            render={
              atWorkspaceLimit ? (
                <Button variant="ghost" size="icon" className={triggerClassName} onClick={() => setOpenUpgrade(true)}>
                  <PlusIcon className="size-5" />
                </Button>
              ) : (
                <DialogTrigger
                  render={
                    <Button variant="ghost" size="icon" className={triggerClassName}>
                      <PlusIcon className="size-5" />
                    </Button>
                  }
                />
              )
            }
          />

          <TooltipContent side="right">
            <p>{atWorkspaceLimit ? "Upgrade to create more workspaces" : "Create Workspace"}</p>
          </TooltipContent>
        </Tooltip>

        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Create New Workspace</DialogTitle>
            <DialogDescription>Please enter the name of the new workspace.</DialogDescription>
          </DialogHeader>

          <form id="form-create-workspace" onSubmit={form.handleSubmit(onSubmit)}>
            <FieldGroup>
              <Controller
                name="name"
                control={form.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="form-create-workspace-name">Workspace Name</FieldLabel>
                    <Input
                      {...field}
                      id="form-create-workspace-name"
                      aria-invalid={fieldState.invalid}
                      placeholder="My New Workspace"
                      autoComplete="off"
                      disabled={createWorkspaceMutation.isPending}
                    />
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                  </Field>
                )}
              />
            </FieldGroup>
          </form>

          <DialogFooter>
            <Field orientation="horizontal" className="justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => handleOpenChange(false)}
                disabled={createWorkspaceMutation.isPending}
              >
                Cancel
              </Button>

              <Button type="submit" form="form-create-workspace" disabled={createWorkspaceMutation.isPending}>
                {createWorkspaceMutation.isPending ? "Creating..." : "Create Workspace"}
              </Button>
            </Field>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <UpgradeDialog
        open={openUpgrade}
        onOpenChange={setOpenUpgrade}
        feature="workspaces"
        limit={maxWorkspaces}
        usage={plan?.usage.workspaces}
        planKey={plan?.planKey}
      />
    </>
  );
}
