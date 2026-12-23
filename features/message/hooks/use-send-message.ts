"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useCurrentUser } from "@/features/auth/providers/current-user-provider";
import { orpc } from "@/lib/orpc";
import {
  addMessage,
  buildOptimisticMessage,
  replaceOptimisticMessage,
  snapshotMessages,
} from "@/lib/query/message-cache";

type UseSendMessageOptions = {
  /** Preview of the attachment, shown until the message is saved. */
  imageUrl?: string;
  onSent: () => void;
};

/** Posts a message, or a thread reply when `threadId` is set. */
export function useSendMessage({ imageUrl, onSent }: UseSendMessageOptions) {
  const queryClient = useQueryClient();
  const author = useCurrentUser();

  return useMutation(
    orpc.message.create.mutationOptions({
      onMutate: async (variables) => {
        const optimistic = buildOptimisticMessage({ ...variables, imageUrl, author });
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
        onSent();
      },
    })
  );
}
