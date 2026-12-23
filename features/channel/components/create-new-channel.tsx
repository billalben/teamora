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
  DialogTrigger,
} from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { zodResolver } from "@hookform/resolvers/zod";
import { PlusIcon } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { orpc } from "@/lib/orpc";
import { toast } from "sonner";
import { isDefinedError } from "@orpc/client";
import { useParams, useRouter } from "next/navigation";
import { useWorkspaceRealtime } from "@/features/workspace/providers/workspace-realtime-provider";
import { UpgradeDialog } from "@/features/workspace/components/upgrade-dialog";

export function CreateNewChannel({ idPrefix = "create-channel" }: { idPrefix?: string }) {
  const queryClient = useQueryClient();

  const [openDialog, setOpenDialog] = useState(false);
  const [openUpgrade, setOpenUpgrade] = useState(false);

  const router = useRouter();
  const params = useParams<{ workspaceId: string }>();
  const { sendEvent } = useWorkspaceRealtime();

  const { data: channelList } = useQuery(orpc.channel.list.queryOptions());

  const { data: plan } = useQuery(orpc.plan.get.queryOptions());

  const maxChannels = plan?.limits.maxChannels ?? null;
  const atChannelLimit = maxChannels !== null && (plan?.usage.channels ?? 0) >= maxChannels;

  const form = useForm<ChannelNameSchemaType>({
    resolver: zodResolver(channelNameSchema),
    defaultValues: { name: "" },
  });

  const createChannelMutation = useMutation(
    orpc.channel.create.mutationOptions({
      onSuccess: (newChannel) => {
        toast.success(`Channel ${newChannel.name} created successfully`);
        sendEvent({ type: "channel:created", payload: { channelId: newChannel.id } });

        queryClient.invalidateQueries({
          queryKey: orpc.channel.list.queryKey(),
        });

        queryClient.invalidateQueries({
          queryKey: orpc.plan.get.queryKey(),
        });

        form.reset();
        setOpenDialog(false);

        router.push(`/workspace/${params.workspaceId}/channel/${newChannel.id}`);
      },
      onError: (error) => {
        if (isDefinedError(error)) {
          if (error.code === "LIMIT_REACHED") {
            setOpenDialog(false);
            setOpenUpgrade(true);
            return;
          }

          // Rate limits are surfaced globally by the QueryClient error handler.
          if (error.code !== "RATE_LIMITER") {
            toast.error(error.message);
          }
        } else {
          toast.error("Failed to create channel due to an unexpected error.");
        }
        setOpenDialog(false);
      },
    })
  );

  const handleModalChange = (isOpen: boolean) => {
    if (!isOpen && createChannelMutation.isPending) {
      // Prevent closing the dialog while mutation is in progress
      return;
    }

    setOpenDialog(isOpen);
  };

  const onSubmit = (values: ChannelNameSchemaType) => {
    createChannelMutation.mutate(values);
  };

  // Only workspace admins can create channels.
  if (channelList && !channelList.isAdmin) {
    return null;
  }

  return (
    <>
      <Dialog open={openDialog && !openUpgrade} onOpenChange={handleModalChange}>
        {atChannelLimit ? (
          <Button variant="outline" className="w-full" onClick={() => setOpenUpgrade(true)}>
            <PlusIcon className="size-4" />
            Add Channel
          </Button>
        ) : (
          <DialogTrigger
            id={`${idPrefix}-trigger`}
            render={
              <Button variant="outline" className="w-full">
                <PlusIcon className="size-4" />
                Add Channel
              </Button>
            }
          />
        )}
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

      <UpgradeDialog
        open={openUpgrade}
        onOpenChange={setOpenUpgrade}
        feature="channels"
        limit={maxChannels}
        usage={plan?.usage.channels}
        planKey={plan?.planKey}
      />
    </>
  );
}
