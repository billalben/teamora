import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { buttonVariants } from "@/components/ui/button";
import { AcceptInvitation } from "@/features/auth/components/accept-invitation";
import { SwitchAccountButton } from "@/features/auth/components/switch-account-button";
import { prisma } from "@/server/prisma";
import { getCurrentUser } from "@/server/session";

export const metadata: Metadata = { title: "Join a workspace | Teamora", robots: { index: false } };

type InvitePageProps = {
  params: Promise<{ invitationId: string }>;
};

export default async function InvitePage({ params }: InvitePageProps) {
  const { invitationId } = await params;

  const [user, invitation] = await Promise.all([
    getCurrentUser(),
    prisma.invitation.findUnique({
      where: { id: invitationId },
      select: {
        email: true,
        status: true,
        expiresAt: true,
        organization: { select: { name: true } },
        inviter: { select: { name: true } },
      },
    }),
  ]);

  if (!invitation || invitation.status !== "pending" || invitation.expiresAt < new Date()) {
    return (
      <InviteCard title="This invitation isn't available">
        <p>It may have expired, been cancelled or already been used. Ask a workspace admin for a new link.</p>
        <Link href="/workspace" className={buttonVariants({ variant: "outline" })}>
          Go to Teamora
        </Link>
      </InviteCard>
    );
  }

  const title = `Join ${invitation.organization.name}`;
  const intro = `${invitation.inviter.name} invited you to this workspace.`;

  if (!user) {
    const query = `?redirect=${encodeURIComponent(`/invite/${invitationId}`)}`;

    return (
      <InviteCard title={title}>
        <p>
          {intro} Use <Email>{invitation.email}</Email> to accept.
        </p>
        <Link href={`/sign-up${query}`} className={buttonVariants()}>
          Create account
        </Link>
        <Link href={`/sign-in${query}`} className={buttonVariants({ variant: "outline" })}>
          I already have an account
        </Link>
      </InviteCard>
    );
  }

  if (user.email.toLowerCase() !== invitation.email.toLowerCase()) {
    return (
      <InviteCard title={title}>
        <p>
          This invitation is for <Email>{invitation.email}</Email>, but you&apos;re signed in as{" "}
          <Email>{user.email}</Email>.
        </p>
        <SwitchAccountButton redirectTo={`/invite/${invitationId}`} />
      </InviteCard>
    );
  }

  return (
    <InviteCard title={title}>
      <p>{intro}</p>
      <AcceptInvitation invitationId={invitationId} />
    </InviteCard>
  );
}

function InviteCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-4 text-sm text-muted-foreground">
      <h1 className="text-xl font-semibold wrap-break-word text-foreground">{title}</h1>
      {children}
    </div>
  );
}

function Email({ children }: { children: string }) {
  return <span className="font-medium break-all text-foreground">{children}</span>;
}
