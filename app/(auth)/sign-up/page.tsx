import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { DemoOption } from "@/features/auth/components/demo-option";
import { GuestAccountNotice } from "@/features/auth/components/guest-account-notice";
import { SignUpForm } from "@/features/auth/components/sign-up-form";
import { getSafeRedirect } from "@/lib/safe-redirect";
import { getCurrentUser } from "@/server/session";

export const metadata: Metadata = { title: "Create your account | Teamora" };

type SignUpPageProps = {
  searchParams: Promise<{ redirect?: string | string[] }>;
};

export default async function SignUpPage({ searchParams }: SignUpPageProps) {
  const redirectTo = getSafeRedirect((await searchParams).redirect);

  const user = await getCurrentUser();

  // Guests come here to switch to a real account.
  if (user && !user.isGuest) redirect(redirectTo);

  return (
    <>
      <h1 className="text-xl font-semibold">Create your account</h1>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">Free, and no email confirmation needed.</p>

      <SignUpForm redirectTo={redirectTo} />

      {user ? <GuestAccountNotice /> : <DemoOption />}
    </>
  );
}
