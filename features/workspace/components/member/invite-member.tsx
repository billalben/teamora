"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CopyIcon } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { FormTextField } from "@/components/form-text-field";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { copyInviteLink, getInviteLink } from "@/features/workspace/lib/invite-link";
import { orpc } from "@/lib/orpc";
import { inviteMemberSchema, type InviteMemberSchemaType } from "@/schemas/member";

type InviteMemberProps = {
  workspaceId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function InviteMember({ workspaceId, open, onOpenChange }: InviteMemberProps) {
  const queryClient = useQueryClient();
  const form = useForm<InviteMemberSchemaType>({
    resolver: zodResolver(inviteMemberSchema),
    defaultValues: { email: "", role: "member" },
  });

  const invite = useMutation(
    orpc.workspace.invitation.create.mutationOptions({
      onSuccess: () => queryClient.invalidateQueries({ queryKey: orpc.workspace.invitation.key() }),
    })
  );

  const reset = () => {
    form.reset();
    invite.reset();
  };

  const handleOpenChange = (next: boolean) => {
    if (!next && invite.isPending) return;
    if (next) reset();

    onOpenChange(next);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange} onOpenChangeComplete={(isOpen) => !isOpen && reset()}>
      <DialogContent className="sm:max-w-md">
        {invite.isSuccess ? (
          <>
            <DialogHeader>
              <DialogTitle>Share this link</DialogTitle>
              <DialogDescription>
                Teamora doesn&apos;t send emails. Only {invite.variables.email} can use this link, for the next 7 days.
              </DialogDescription>
            </DialogHeader>

            <div className="flex gap-2">
              <Input
                readOnly
                aria-label="Invitation link"
                value={getInviteLink(invite.data.id)}
                onFocus={(event) => event.target.select()}
              />
              <Button onClick={() => copyInviteLink(invite.data.id)}>
                <CopyIcon />
                Copy
              </Button>
            </div>

            <Button variant="outline" onClick={reset}>
              Invite someone else
            </Button>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Invite a teammate</DialogTitle>
              <DialogDescription>You&apos;ll get a link to share with them.</DialogDescription>
            </DialogHeader>

            <form onSubmit={form.handleSubmit((values) => invite.mutate({ workspaceId, ...values }))} noValidate>
              <FieldGroup>
                <FormTextField
                  control={form.control}
                  name="email"
                  label="Email"
                  type="email"
                  placeholder="teammate@example.com"
                  autoComplete="off"
                  disabled={invite.isPending}
                />

                <Controller
                  control={form.control}
                  name="role"
                  render={({ field }) => (
                    <Field>
                      <FieldLabel htmlFor="invite-role">Role</FieldLabel>
                      <select
                        {...field}
                        id="invite-role"
                        disabled={invite.isPending}
                        className="h-9 rounded-md border border-input bg-background px-3 text-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                      >
                        <option value="member">Member: joins channels they are added to</option>
                        <option value="admin">Admin: manages channels and members</option>
                      </select>
                    </Field>
                  )}
                />

                {invite.error && <FieldError errors={[invite.error]} />}

                <Button type="submit" disabled={invite.isPending}>
                  {invite.isPending ? "Creating link…" : "Create invitation link"}
                </Button>
              </FieldGroup>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
