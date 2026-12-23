"use client";

import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { DemoButton } from "@/features/auth/components/demo-button";
import { REPOSITORY_URL } from "@/features/marketing/lib/links";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { GitHubIcon } from "./github-icon";

/** The two things worth doing here: try the app, or read its code. */
export function DemoActions() {
  const { data: session } = authClient.useSession();

  return (
    <div className="flex flex-wrap items-center gap-3">
      {session ? (
        <Link href="/workspace" className={cn(buttonVariants({ size: "lg" }), "px-5 text-base")}>
          Open your workspace
        </Link>
      ) : (
        <DemoButton size="lg" className="px-5 text-base" />
      )}

      <a href={REPOSITORY_URL} className={cn(buttonVariants({ size: "lg", variant: "outline" }), "px-5 text-base")}>
        <GitHubIcon className="size-4" />
        View the code
      </a>
    </div>
  );
}
