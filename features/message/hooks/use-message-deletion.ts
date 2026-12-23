"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useChannelRealtime } from "@/features/channel/providers/channel-realtime-provider";
import { orpc } from "@/lib/orpc";
import { setMessage, snapshotMessages, updateMessage } from "@/lib/query/message-cache";
import type { Message } from "@/schemas/message";

export function useDeleteMessage(message: Message) {
  const queryClient = useQueryClient();
  const { sendEvent } = useChannelRealtime();

  const mutation = useMutation(
    orpc.message.delete.mutationOptions({
      onMutate: async () => {
        const rollback = await snapshotMessages(queryClient, message);

        updateMessage(queryClient, message, (current) => ({
          ...current,
          content: null,
          imageUrl: null,
          deletedAt: new Date(),
        }));

        return { rollback };
      },
      onError: (error, _variables, context) => {
        context?.rollback();
        toast.error(error.message);
      },
      onSuccess: (deleted) => {
        setMessage(queryClient, deleted);
        sendEvent({ type: "message:deleted", payload: { message: deleted } });
      },
    })
  );

  return {
    deleteMessage: () => mutation.mutate({ messageId: message.id }),
    isPending: mutation.isPending,
  };
}

/** Not optimistic: the client no longer has the text of a deleted message. */
export function useRestoreMessage(message: Message) {
  const queryClient = useQueryClient();
  const { sendEvent } = useChannelRealtime();

  const mutation = useMutation(
    orpc.message.restore.mutationOptions({
      onError: (error) => {
        toast.error(error.message);
      },
      onSuccess: (restored) => {
        setMessage(queryClient, restored);
        sendEvent({ type: "message:restored", payload: { message: restored } });
      },
    })
  );

  return {
    restoreMessage: () => mutation.mutate({ messageId: message.id }),
    isPending: mutation.isPending,
  };
}
