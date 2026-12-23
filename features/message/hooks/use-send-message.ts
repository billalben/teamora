"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useCurrentUser } from "@/features/auth/providers/current-user-provider";
import { useChannelRealtime } from "@/features/channel/providers/channel-realtime-provider";
import { orpc } from "@/lib/orpc";
import {
  addMessage,
  buildOptimisticMessage,
  replaceOptimisticMessage,
  snapshotMessages,
} from "@/lib/query/message-cache";

/** Posts a message, or a thread reply when `threadId` is set. */
export function useSendMessage({ onSent }: { onSent: () => void }) {
  const queryClient = useQueryClient();
  const author = useCurrentUser();
  const { sendEvent } = useChannelRealtime();

  return useMutation(
    orpc.message.create.mutationOptions({
      onMutate: async (variables) => {
        const optimistic = buildOptimisticMessage({ ...variables, author });
        const rollback = await snapshotMessages(queryClient, optimistic);

        addMessage(queryClient, optimistic);

        return { rollback, optimisticId: optimistic.id };
      },
      onError: (_error, _variables, context) => {
        context?.rollback();
        toast.error("Failed to send message. Please try again.");
      },
      onSuccess: (message, _variables, context) => {
        replaceOptimisticMessage(queryClient, context.optimisticId, message);
        sendEvent({ type: "message:created", payload: { message } });
        onSent();
      },
    })
  );
}
