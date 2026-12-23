"use client";

import Link from "next/link";
import { AnimatedGroup } from "@/components/ui/animated-group";
import { buttonVariants } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

const transitionVariants = {
  item: {
    hidden: {
      opacity: 0,
      filter: "blur(12px)",
      y: 12,
    },
    visible: {
      opacity: 1,
      filter: "blur(0px)",
      y: 0,
      transition: {
        type: "spring" as const,
        bounce: 0.3,
        duration: 1.5,
      },
    },
  },
};

const variants = {
  container: {
    visible: {
      transition: {
        staggerChildren: 0.05,
        delayChildren: 0.75,
      },
    },
  },
  ...transitionVariants,
};

export function HeroActions() {
  const { data: session } = authClient.useSession();
  const user = session?.user;

  const actions = user
    ? [
        <div key="dashboard" className="bg-foreground/10 rounded-[calc(var(--radius-xl)+0.125rem)] border p-0.5">
          <Link href="/workspace" className={buttonVariants({ size: "lg", className: "rounded-xl px-5 text-base" })}>
            <span className="text-nowrap">Go to dashboard</span>
          </Link>
        </div>,
      ]
    : [
        <div key="register" className="bg-foreground/10 rounded-[calc(var(--radius-xl)+0.125rem)] border p-0.5">
          <Link href="/sign-up" className={buttonVariants({ size: "lg", className: "rounded-xl px-5 text-base" })}>
            <span className="text-nowrap">Get started</span>
          </Link>
        </div>,
        <Link
          href="/sign-in"
          key="login"
          className={buttonVariants({
            size: "lg",
            variant: "ghost",
            className: "h-10.5 rounded-xl px-5",
          })}
        >
          <span className="text-nowrap">Sign in</span>
        </Link>,
      ];

  return (
    <AnimatedGroup variants={variants} className="mt-12 flex flex-col items-center justify-center gap-2 md:flex-row">
      {actions}
    </AnimatedGroup>
  );
}
