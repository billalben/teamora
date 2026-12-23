"use client";

import { Button } from "@/components/ui/button";
import { signOut } from "@/features/auth/lib/sign-out";

export function SwitchAccountButton({ redirectTo }: { redirectTo: string }) {
  return <Button onClick={() => signOut(redirectTo)}>Use another account</Button>;
}
