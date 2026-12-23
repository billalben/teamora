import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { DemoOption } from "@/features/auth/components/demo-option";
import { GuestAccountNotice } from "@/features/auth/components/guest-account-notice";
import { SignInForm } from "@/features/auth/components/sign-in-form";
import { getSafeRedirect } from "@/lib/safe-redirect";
import { getCurrentUser } from "@/server/session";

export const metadata: Metadata = { title: "Sign in | Teamora" };

type SignInPageProps = {
  searchParams: Promise<{ redirect?: string | string[] }>;
};

export default async function SignInPage({ searchParams }: SignInPageProps) {
  const redirectTo = getSafeRedirect((await searchParams).redirect);

  const user = await getCurrentUser();

  // Guests come here to switch to a real account.
  if (user && !user.isGuest) redirect(redirectTo);

  return (
    <>
      <h1 className="text-xl font-semibold">Sign in</h1>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">Welcome back. Sign in to continue.</p>

      <SignInForm redirectTo={redirectTo} />

      {user ? <GuestAccountNotice /> : <DemoOption />}
    </>
  );
}
