import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";

export async function signOut(redirectTo = "/") {
  const { error } = await authClient.signOut();

  if (error) {
    toast.error("We couldn't sign you out. Please try again.");
    return;
  }

  // A full load clears everything cached for this user.
  window.location.assign(redirectTo);
}
