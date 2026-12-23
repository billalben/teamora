"use client";

import { useParams, useRouter } from "next/navigation";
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
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

type LeaveChannelProps = {
  channelId: string;
  channelName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function LeaveChannel({ channelId, channelName, open, onOpenChange }: LeaveChannelProps) {
  const router = useRouter();
  const params = useParams<{ workspaceId: string }>();
  const queryClient = useQueryClient();

  const leaveMutation = useMutation(
    orpc.channel.leave.mutationOptions({
      onSuccess: () => {
        toast.success(`You left #${channelName}`);
        onOpenChange(false);

        void queryClient.invalidateQueries({ queryKey: orpc.channel.list.key() });
        router.push(`/workspace/${params.workspaceId}`);
      },
      onError: (error) => {
        toast.error(error.message);
      },
    })
  );

  const handleOpenChange = (next: boolean) => {
    if (!next && leaveMutation.isPending) {
      return;
    }

    onOpenChange(next);
  };

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Leave #{channelName}?</AlertDialogTitle>
          <AlertDialogDescription>
            You will no longer see this channel. An admin can add you back later.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={leaveMutation.isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            disabled={leaveMutation.isPending}
            onClick={() => leaveMutation.mutate({ channelId })}
            variant="destructive"
          >
            {leaveMutation.isPending ? "Leaving..." : "Leave channel"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
