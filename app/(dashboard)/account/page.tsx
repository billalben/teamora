import { ArrowLeftIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { buttonVariants } from "@/components/ui/button";
import { ChangePasswordForm } from "@/features/auth/components/change-password-form";
import { ProfileForm } from "@/features/auth/components/profile-form";
import { GUEST_LIFETIME_HOURS } from "@/lib/guest";
import { getCurrentUser } from "@/server/session";

export const metadata: Metadata = { title: "Account | Teamora" };

export default async function AccountPage() {
  const user = await getCurrentUser();

  if (!user) redirect("/sign-in?redirect=/account");

  return (
    <main className="mx-auto flex w-full max-w-lg flex-col gap-6 p-6 md:py-12">
      <Link href="/workspace" className={buttonVariants({ variant: "ghost", size: "sm", className: "self-start" })}>
        <ArrowLeftIcon />
        Back to workspace
      </Link>

      <div>
        <h1 className="text-2xl font-semibold">Account</h1>
        <p className="text-sm text-muted-foreground">
          {user.isGuest ? "Temporary demo account" : `Signed in as ${user.email}`}
        </p>
      </div>

      <section className="rounded-xl border bg-card p-6">
        <h2 className="mb-4 font-medium">Profile</h2>
        <ProfileForm name={user.name} />
      </section>

      {user.isGuest ? (
        <section className="rounded-xl border bg-card p-6">
          <h2 className="font-medium">Keep using Teamora</h2>
          <p className="mb-4 text-sm text-muted-foreground">
            This demo is deleted after {GUEST_LIFETIME_HOURS} hours. Create an account to start your own workspace.
          </p>
          <Link href="/sign-up" className={buttonVariants()}>
            Create an account
          </Link>
        </section>
      ) : (
        <section className="rounded-xl border bg-card p-6">
          <h2 className="font-medium">Password</h2>
          <p className="mb-4 text-sm text-muted-foreground">Changing it signs you out on your other devices.</p>
          <ChangePasswordForm />
        </section>
      )}
    </main>
  );
}
