import Link from "next/link";
import { GUEST_LIFETIME_HOURS } from "@/lib/guest";

export function GuestBanner() {
  return (
    <p className="border-b border-border bg-secondary px-4 py-1.5 text-center text-xs text-muted-foreground">
      Private demo, deleted after {GUEST_LIFETIME_HOURS} hours.{" "}
      <Link href="/sign-up" className="font-medium text-foreground underline underline-offset-4">
        Create an account
      </Link>
    </p>
  );
}
