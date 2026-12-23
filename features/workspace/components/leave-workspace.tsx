"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { orpc } from "@/lib/orpc";

type LeaveWorkspaceProps = {
  workspaceId: string;
  name: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function LeaveWorkspace({ workspaceId, name, open, onOpenChange }: LeaveWorkspaceProps) {
  const router = useRouter();
  const queryClient = useQueryClient();

  const leave = useMutation(
    orpc.workspace.member.leave.mutationOptions({
      onSuccess: () => {
        void queryClient.invalidateQueries({ queryKey: orpc.workspace.list.key() });
        router.replace("/workspace");
      },
      onError: (error) => toast.error(error.message),
    })
  );

  const isBusy = leave.isPending || leave.isSuccess;

  return (
    <AlertDialog open={open} onOpenChange={(next) => !isBusy && onOpenChange(next)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Leave {name}?</AlertDialogTitle>
          <AlertDialogDescription>
            You will lose access to its channels. To come back, you&apos;ll need a new invitation.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isBusy}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            disabled={isBusy}
            onClick={() => leave.mutate({ workspaceId })}
            className="bg-destructive text-white hover:bg-destructive/90"
          >
            {isBusy ? "Leaving…" : "Leave workspace"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
