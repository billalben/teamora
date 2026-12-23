"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { FieldGroup } from "@/components/ui/field";
import { authClient } from "@/lib/auth-client";
import { profileSchema, type ProfileValues } from "@/schemas/auth";
import { FormTextField } from "@/components/form-text-field";

export function ProfileForm({ name }: ProfileValues) {
  const router = useRouter();
  const form = useForm<ProfileValues>({ resolver: zodResolver(profileSchema), defaultValues: { name } });
  const { isSubmitting, isDirty } = form.formState;

  const onSubmit = async (values: ProfileValues) => {
    const { error } = await authClient.updateUser(values);

    if (error) {
      toast.error(error.message ?? "We couldn't save your profile. Please try again.");
      return;
    }

    form.reset(values);
    router.refresh();
    toast.success("Profile saved");
  };

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup>
        <FormTextField control={form.control} name="name" label="Name" autoComplete="name" />
        <Button type="submit" className="self-start" disabled={!isDirty || isSubmitting}>
          {isSubmitting ? "Saving…" : "Save"}
        </Button>
      </FieldGroup>
    </form>
  );
}
