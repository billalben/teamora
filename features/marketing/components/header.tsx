"use client";

import { MenuIcon, XIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { IconButton } from "@/components/icon-button";
import { buttonVariants } from "@/components/ui/button";
import { DemoButton } from "@/features/auth/components/demo-button";
import { REPOSITORY_URL } from "@/features/marketing/lib/links";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { Logo } from "./logo";

const links = [
  { name: "Features", href: "#features" },
  { name: "AI", href: "#ai" },
  { name: "How it's built", href: "#engineering" },
  { name: "Questions", href: "#faq" },
  { name: "GitHub", href: REPOSITORY_URL },
];

export function Header() {
  const [isOpen, setIsOpen] = useState(false);
  const { data: session, isPending } = authClient.useSession();

  return (
    <header className="fixed inset-x-0 top-0 z-20 border-b bg-background/85 backdrop-blur-lg">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-6">
        <Logo />

        <nav
          id="site-menu"
          aria-label="Main"
          className={cn(
            "max-md:absolute max-md:inset-x-0 max-md:top-full max-md:border-b max-md:bg-background max-md:px-6 max-md:py-4 md:block",
            !isOpen && "max-md:hidden"
          )}
        >
          <ul className="flex flex-col gap-1 md:flex-row">
            {links.map(({ name, href }) => (
              <li key={name}>
                <a
                  href={href}
                  onClick={() => setIsOpen(false)}
                  className="block rounded-md py-2 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring md:px-3"
                >
                  {name}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        {/* Hidden, not removed, until the session is known, so nothing moves. */}
        <div className={cn("ml-auto flex items-center gap-2", isPending && "invisible")}>
          {session ? (
            <Link href="/workspace" className={buttonVariants({ size: "sm" })}>
              Open your workspace
            </Link>
          ) : (
            <>
              <Link href="/sign-in" className={buttonVariants({ size: "sm", variant: "ghost" })}>
                Sign in
              </Link>
              <DemoButton size="sm" className="max-sm:hidden" />
            </>
          )}
        </div>

        <IconButton
          label={isOpen ? "Close menu" : "Open menu"}
          aria-expanded={isOpen}
          aria-controls="site-menu"
          className="-mr-2 md:hidden"
          onClick={() => setIsOpen((current) => !current)}
        >
          {isOpen ? <XIcon /> : <MenuIcon />}
        </IconButton>
      </div>
    </header>
  );
}
