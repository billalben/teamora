import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignUpForm } from "@/features/auth/components/sign-up-form";
import { getSafeRedirect } from "@/lib/safe-redirect";
import { getCurrentUser } from "@/server/session";

export const metadata: Metadata = { title: "Create your account | Teamora" };

type SignUpPageProps = {
  searchParams: Promise<{ redirect?: string | string[] }>;
};

export default async function SignUpPage({ searchParams }: SignUpPageProps) {
  const redirectTo = getSafeRedirect((await searchParams).redirect);

  if (await getCurrentUser()) redirect(redirectTo);

  return (
    <>
      <h1 className="text-xl font-semibold">Create your account</h1>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">Free, and no email confirmation needed.</p>

      <SignUpForm redirectTo={redirectTo} />
    </>
  );
}
