"use client";
import { useState } from "react";
import { channelNameSchema, transformChannelName, type ChannelNameSchemaType } from "@/schemas/channel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { zodResolver } from "@hookform/resolvers/zod";
import { PlusIcon } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { orpc } from "@/lib/orpc";
import { toast } from "sonner";
import { isDefinedError } from "@orpc/client";
import { useRouter } from "next/navigation";
import { useCurrentWorkspace } from "@/features/workspace/hooks/use-current-workspace";

export function CreateNewChannel() {
  const { isAdmin } = useCurrentWorkspace();
  const [isOpen, setIsOpen] = useState(false);

  // Only workspace admins can create channels.
  if (!isAdmin) return null;

  return (
    <>
      <Button type="button" variant="outline" className="w-full" onClick={() => setIsOpen(true)}>
        <PlusIcon className="size-4" />
        Add Channel
      </Button>

      <CreateChannelDialog open={isOpen} onOpenChange={setIsOpen} />
    </>
  );
}

type CreateChannelDialogProps = { open: boolean; onOpenChange: (open: boolean) => void };

export function CreateChannelDialog({ open, onOpenChange }: CreateChannelDialogProps) {
  const queryClient = useQueryClient();

  const router = useRouter();
  const { workspaceId } = useCurrentWorkspace();

  const form = useForm<ChannelNameSchemaType>({
    resolver: zodResolver(channelNameSchema),
    defaultValues: { name: "" },
  });

  const createChannelMutation = useMutation(
    orpc.channel.create.mutationOptions({
      onSuccess: (newChannel) => {
        queryClient.invalidateQueries({
          queryKey: orpc.channel.list.key(),
        });

        form.reset();
        onOpenChange(false);

        router.push(`/workspace/${workspaceId}/channel/${newChannel.id}`);
      },
      onError: (error) => {
        if (isDefinedError(error)) {
          // Rate limits are surfaced globally by the QueryClient error handler.
          if (error.code !== "RATE_LIMITER") {
            toast.error(error.message);
          }
        } else {
          toast.error("Failed to create channel due to an unexpected error.");
        }
      },
    })
  );

  const handleModalChange = (isOpen: boolean) => {
    if (!isOpen && createChannelMutation.isPending) {
      // Prevent closing the dialog while mutation is in progress
      return;
    }

    onOpenChange(isOpen);
  };

  const onSubmit = (values: ChannelNameSchemaType) => {
    createChannelMutation.mutate({ ...values, workspaceId });
  };

  return (
    <Dialog open={open} onOpenChange={handleModalChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Create a Channel</DialogTitle>
          <DialogDescription>Create a new channel to collaborate with your team members.</DialogDescription>
        </DialogHeader>
        <form id="form-create-channel" onSubmit={form.handleSubmit(onSubmit)}>
          <FieldGroup>
            <Controller
              name="name"
              control={form.control}
              render={({ field, fieldState }) => {
                // Calculate transformed name here, using field.value
                const transformedName = field.value ? transformChannelName(field.value) : "";

                return (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="form-create-channel-name">Channel Name</FieldLabel>
                    <Input
                      {...field}
                      id="form-create-channel-name"
                      aria-invalid={fieldState.invalid}
                      placeholder="My New Channel"
                      autoComplete="off"
                      disabled={createChannelMutation.isPending}
                    />
                    {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
                    {transformedName && transformedName !== field.value && (
                      <p className="mt-1 text-sm text-muted-foreground">
                        Suggested channel name: <strong>{transformedName}</strong>
                      </p>
                    )}
                  </Field>
                );
              }}
            />
          </FieldGroup>
        </form>
        <DialogFooter>
          <Field orientation="horizontal" className="justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleModalChange(false)}
              disabled={createChannelMutation.isPending}
            >
              Cancel
            </Button>
            <Button type="submit" form="form-create-channel" disabled={createChannelMutation.isPending}>
              {createChannelMutation.isPending ? "Creating..." : "Create Channel"}
            </Button>
          </Field>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
