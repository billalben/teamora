import Link from "next/link";

/** Shown to guests on the sign-in and sign-up pages. */
export function GuestAccountNotice() {
  return (
    <p className="mt-6 border-t pt-6 text-center text-xs text-muted-foreground">
      Continuing ends your demo and deletes its workspace.{" "}
      <Link href="/workspace" className="font-medium text-foreground underline underline-offset-4">
        Back to the demo
      </Link>
    </p>
  );
}
