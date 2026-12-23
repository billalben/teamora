"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useCurrentUser } from "@/features/auth/providers/current-user-provider";
import { useChannelRealtime } from "@/features/channel/providers/channel-realtime-provider";
import { groupReactions } from "@/features/message/lib/group-reactions";
import { orpc } from "@/lib/orpc";
import { snapshotMessages, toggleReaction, updateMessage } from "@/lib/query/message-cache";
import { cn } from "@/lib/utils";
import type { Message } from "@/schemas/message";
import { EmojiReaction } from "./emoji-reaction";

export function ReactionsBar({ message }: { message: Message }) {
  const queryClient = useQueryClient();
  const { id: userId } = useCurrentUser();
  const { sendEvent } = useChannelRealtime();
  const groups = useMemo(() => groupReactions(message.reactions, userId), [message.reactions, userId]);

  const toggleMutation = useMutation(
    orpc.message.reaction.toggle.mutationOptions({
      onMutate: async ({ emoji }) => {
        const rollback = await snapshotMessages(queryClient, message);

        updateMessage(queryClient, message, (current) => ({
          ...current,
          reactions: toggleReaction(current.reactions, emoji, userId),
        }));

        return { rollback };
      },
      onError: (_error, _variables, context) => {
        context?.rollback();
        toast.error("Failed to update reaction");
      },
      onSuccess: ({ messageId, reactions }) => {
        updateMessage(queryClient, message, (current) => ({ ...current, reactions }));
        sendEvent({ type: "reaction:updated", payload: { messageId, threadId: message.threadId, reactions } });
      },
    })
  );

  const toggle = (emoji: string) => toggleMutation.mutate({ messageId: message.id, emoji });

  return (
    <div className="mt-1 flex flex-wrap items-center gap-1">
      {groups.map(({ emoji, count, reactedByMe }) => (
        <Button
          key={emoji}
          variant="ghost"
          type="button"
          aria-pressed={reactedByMe}
          className={cn("flex items-center gap-2 text-xs", reactedByMe && "border border-primary/20 bg-primary/10")}
          onClick={() => toggle(emoji)}
        >
          <span className="text-sm">{emoji}</span>
          <span className="text-sm">{count}</span>
        </Button>
      ))}

      <EmojiReaction onSelectEmoji={toggle} />
    </div>
  );
}
