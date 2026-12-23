"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2Icon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { orpc } from "@/lib/orpc";
import { setMessage } from "@/lib/query/message-cache";
import type { Message } from "@/schemas/message";

type DeletedMessageProps = {
  message: Message;
  isOwn: boolean;
};

export function DeletedMessage({ message, isOwn }: DeletedMessageProps) {
  const queryClient = useQueryClient();

  // Not optimistic: the client no longer has the text.
  const { mutate: restore, isPending } = useMutation(
    orpc.message.restore.mutationOptions({
      onSuccess: (restored) => setMessage(queryClient, restored),
      onError: (error) => toast.error(error.message),
    })
  );

  return (
    <div className="flex items-center gap-2 text-sm text-muted-foreground">
      <span className="italic">This message was deleted.</span>

      {isOwn && message.canRestore && (
        <Button
          variant="link"
          size="sm"
          className="h-auto p-0 text-xs"
          onClick={() => restore({ messageId: message.id })}
          disabled={isPending}
        >
          {isPending && <Loader2Icon className="animate-spin" />}
          Undo
        </Button>
      )}
    </div>
  );
}
