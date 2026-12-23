import Link from "next/link";
import ThemeToggle from "@/components/ui/theme-toggle";
import { REPOSITORY_URL } from "@/features/marketing/lib/links";
import { Logo } from "./logo";

const linkClass = "hover:text-foreground";

export function Footer() {
  return (
    <footer className="border-t">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 gap-y-4 px-6 py-8 text-sm text-muted-foreground">
        <Logo />
        <p>A portfolio project.</p>

        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 sm:ml-auto">
          <a href={REPOSITORY_URL} className={linkClass}>
            GitHub
          </a>
          <Link href="/sign-in" className={linkClass}>
            Sign in
          </Link>
          <Link href="/sign-up" className={linkClass}>
            Create an account
          </Link>
        </nav>

        <ThemeToggle />
      </div>
    </footer>
  );
}
