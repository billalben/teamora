"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { FieldError, FieldGroup } from "@/components/ui/field";
import { authClient } from "@/lib/auth-client";
import { changePasswordSchema, type ChangePasswordValues } from "@/schemas/auth";
import { FormTextField } from "@/components/form-text-field";

export function ChangePasswordForm() {
  const form = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: "", newPassword: "" },
  });
  const { errors, isSubmitting } = form.formState;

  const onSubmit = async (values: ChangePasswordValues) => {
    const { error } = await authClient.changePassword({ ...values, revokeOtherSessions: true });

    if (error) {
      form.setError("root", { message: error.message ?? "We couldn't change your password. Please try again." });
      return;
    }

    form.reset();
    toast.success("Password changed");
  };

  return (
    <form method="post" onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup>
        <FormTextField
          control={form.control}
          name="currentPassword"
          label="Current password"
          type="password"
          autoComplete="current-password"
        />
        <FormTextField
          control={form.control}
          name="newPassword"
          label="New password"
          type="password"
          autoComplete="new-password"
        />

        {errors.root && <FieldError errors={[errors.root]} />}

        <Button type="submit" className="self-start" disabled={isSubmitting}>
          {isSubmitting ? "Changing…" : "Change password"}
        </Button>
      </FieldGroup>
    </form>
  );
}
