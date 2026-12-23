import { toast } from "sonner";

export function getInviteLink(invitationId: string) {
  return `${window.location.origin}/invite/${invitationId}`;
}

export async function copyInviteLink(invitationId: string) {
  try {
    await navigator.clipboard.writeText(getInviteLink(invitationId));
    toast.success("Invitation link copied");
  } catch {
    toast.error("We couldn't copy the link. Select it and copy it yourself.");
  }
}
