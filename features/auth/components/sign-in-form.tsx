"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { FieldError, FieldGroup } from "@/components/ui/field";
import { authClient } from "@/lib/auth-client";
import { signInSchema, type SignInValues } from "@/schemas/auth";
import { FormTextField } from "@/components/form-text-field";

export function SignInForm({ redirectTo }: { redirectTo: string }) {
  const form = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "" },
  });
  const { errors, isSubmitting, isSubmitSuccessful } = form.formState;

  const onSubmit = async (values: SignInValues) => {
    const { error } = await authClient.signIn.email(values);

    if (error) {
      form.setError("root", { message: error.message ?? "We couldn't sign you in. Please try again." });
      return;
    }

    // A full load, so nothing cached for a previous user survives.
    window.location.assign(redirectTo);
  };

  return (
    // `method` keeps credentials out of the URL if this submits before hydration.
    <form method="post" onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <FieldGroup>
        <FormTextField control={form.control} name="email" label="Email" type="email" autoComplete="email" />
        <FormTextField
          control={form.control}
          name="password"
          label="Password"
          type="password"
          autoComplete="current-password"
        />

        {errors.root && <FieldError errors={[errors.root]} />}

        <Button type="submit" disabled={isSubmitting || isSubmitSuccessful}>
          {isSubmitting || isSubmitSuccessful ? "Signing in…" : "Sign in"}
        </Button>
      </FieldGroup>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        New to Teamora?{" "}
        <Link
          href={`/sign-up?redirect=${encodeURIComponent(redirectTo)}`}
          className="font-medium text-foreground underline underline-offset-4"
        >
          Create an account
        </Link>
      </p>
    </form>
  );
}
