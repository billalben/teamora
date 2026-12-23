"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { FieldError, FieldGroup } from "@/components/ui/field";
import { authClient } from "@/lib/auth-client";
import { signUpSchema, type SignUpValues } from "@/schemas/auth";
import { FormTextField } from "@/components/form-text-field";

export function SignUpForm({ redirectTo }: { redirectTo: string }) {
  const form = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { name: "", email: "", password: "" },
  });
  const { errors, isSubmitting, isSubmitSuccessful } = form.formState;

  const onSubmit = async (values: SignUpValues) => {
    const { error } = await authClient.signUp.email(values);

    if (error) {
      form.setError("root", { message: error.message ?? "We couldn't create your account. Please try again." });
      return;
    }

    window.location.assign(redirectTo);
  };

  return (
    // `method` keeps credentials out of the URL if this submits before hydration.
    <form method="post" onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup>
        <FormTextField control={form.control} name="name" label="Name" autoComplete="name" />
        <FormTextField control={form.control} name="email" label="Email" type="email" autoComplete="email" />
        <FormTextField
          control={form.control}
          name="password"
          label="Password"
          type="password"
          autoComplete="new-password"
        />

        {errors.root && <FieldError errors={[errors.root]} />}

        <Button type="submit" disabled={isSubmitting || isSubmitSuccessful}>
          {isSubmitting || isSubmitSuccessful ? "Creating account…" : "Create account"}
        </Button>
      </FieldGroup>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link
          href={`/sign-in?redirect=${encodeURIComponent(redirectTo)}`}
          className="font-medium text-foreground underline underline-offset-4"
        >
          Sign in
        </Link>
      </p>
    </form>
  );
}
