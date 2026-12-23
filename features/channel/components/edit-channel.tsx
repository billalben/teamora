"use client";

import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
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
import { orpc } from "@/lib/orpc";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

type EditChannelProps = {
  channelId: string;
  channelName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function EditChannel({ channelId, channelName, open, onOpenChange }: EditChannelProps) {
  const queryClient = useQueryClient();

  const form = useForm<ChannelNameSchemaType>({
    resolver: zodResolver(channelNameSchema),
    values: { name: channelName },
  });

  const updateMutation = useMutation(
    orpc.channel.update.mutationOptions({
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: orpc.channel.list.key() });
        queryClient.invalidateQueries({ queryKey: orpc.channel.get.key({ input: { channelId } }) });
        onOpenChange(false);
      },
      onError: (error) => {
        toast.error(error.message);
      },
    })
  );

  const handleOpenChange = (next: boolean) => {
    if (!next && updateMutation.isPending) {
      return;
    }

    if (!next) {
      form.reset();
    }

    onOpenChange(next);
  };

  const onSubmit = (values: ChannelNameSchemaType) => {
    updateMutation.mutate({ channelId, name: values.name });
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Rename channel</DialogTitle>
          <DialogDescription>Choose a new name for this channel.</DialogDescription>
        </DialogHeader>

        <form id="form-edit-channel" onSubmit={form.handleSubmit(onSubmit)}>
          <FieldGroup>
            <Controller
              name="name"
              control={form.control}
              render={({ field, fieldState }) => {
                const transformedName = field.value ? transformChannelName(field.value) : "";

                return (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="form-edit-channel-name">Channel Name</FieldLabel>
                    <Input
                      {...field}
                      id="form-edit-channel-name"
                      aria-invalid={fieldState.invalid}
                      placeholder="my-channel"
                      autoComplete="off"
                      disabled={updateMutation.isPending}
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
              onClick={() => handleOpenChange(false)}
              disabled={updateMutation.isPending}
            >
              Cancel
            </Button>
            <Button type="submit" form="form-edit-channel" disabled={updateMutation.isPending}>
              {updateMutation.isPending ? "Saving..." : "Save changes"}
            </Button>
          </Field>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
