"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { pauseMessageRefetches, refreshPins, updateMessage } from "@/lib/query/message-cache";
import type { Message } from "@/schemas/message";

type OptimisticMessageOptions<TVariables, TResult> = {
  mutationFn: (variables: TVariables) => Promise<TResult>;
  /** The message as it should look right away. */
  apply: (current: Message, variables: TVariables) => Message;
  /** The message once the server has answered. */
  settle: (current: Message, result: TResult) => Message;
  onSuccess?: () => void;
};

/**
 * Changes a message on screen before the server confirms it. On failure only
 * this message goes back, so others that arrived meanwhile stay.
 */
export function useOptimisticMessage<TVariables, TResult>(
  message: Message,
  { mutationFn, apply, settle, onSuccess }: OptimisticMessageOptions<TVariables, TResult>
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    onMutate: async (variables) => {
      const resumeRefetches = await pauseMessageRefetches(queryClient, message);

      updateMessage(queryClient, message, (current) => apply(current, variables));

      return { previous: message, resumeRefetches };
    },
    onError: (error, _variables, context) => {
      if (context) {
        // Replies may have arrived since, so their count is not rolled back.
        updateMessage(queryClient, message, ({ replyCount }) => ({ ...context.previous, replyCount }));
      }

      toast.error(error.message);
    },
    onSuccess: (result) => {
      updateMessage(queryClient, message, (current) => settle(current, result));
      refreshPins(queryClient, message.channelId);
      onSuccess?.();
    },
    onSettled: (_result, _error, _variables, context) => context?.resumeRefetches(),
  });
}
