"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useCurrentUser } from "@/features/auth/providers/current-user-provider";
import { draftKey, type Draft, returnToComposer } from "@/features/message/lib/drafts";
import { orpc } from "@/lib/orpc";
import { addMessage } from "@/lib/query/message-cache";
import { type OutgoingMessage, putInOutbox, removeFromOutbox } from "@/lib/query/outbox";
import { trimRichText } from "@/lib/rich-text/trim";
import { EMPTY_RICH_TEXT } from "@/schemas/message";

type Conversation = {
  channelId: string;
  /** Set to reply in a thread. */
  threadId: string | null;
};

/** Sends messages through the outbox, one at a time so they arrive in order. */
export function useSendMessage({ channelId, threadId }: Conversation) {
  const queryClient = useQueryClient();
  const author = useCurrentUser();

  const { mutate } = useMutation({
    scope: { id: `send:${threadId ?? channelId}` },
    mutationFn: ({ content, attachment }: OutgoingMessage) =>
      orpc.message.create.call({
        content: content ?? EMPTY_RICH_TEXT,
        channelId,
        threadId: threadId ?? undefined,
        attachmentId: attachment?.id,
      }),
    onMutate: (outgoing) => putInOutbox(queryClient, { ...outgoing, delivery: "sending", error: undefined }),
    onError: (error, outgoing) =>
      putInOutbox(queryClient, { ...outgoing, delivery: "failed", error: getSendError(error) }),
    onSuccess: (saved, outgoing) => {
      removeFromOutbox(queryClient, outgoing);
      addMessage(queryClient, saved);
    },
  });

  return {
    send: ({ content, attachment }: Draft) =>
      mutate({
        id: `outgoing-${crypto.randomUUID()}`,
        channelId,
        threadId,
        content: trimRichText(content),
        imageUrl: attachment?.url ?? null,
        attachment,
        createdAt: new Date(),
        editedAt: null,
        deletedAt: null,
        pinnedAt: null,
        canRestore: false,
        author: { id: author.id, name: author.name, image: author.image },
        reactions: [],
        replyCount: 0,
        delivery: "sending",
      }),

    retry: (outgoing: OutgoingMessage) => mutate(outgoing),

    /** Takes a failed message out of the list and back into the composer. */
    edit: (outgoing: OutgoingMessage) => {
      removeFromOutbox(queryClient, outgoing);
      returnToComposer(draftKey({ userId: author.id, channelId, threadId }), {
        content: outgoing.content ?? EMPTY_RICH_TEXT,
        attachment: outgoing.attachment,
      });
    },

    discard: (outgoing: OutgoingMessage) => {
      removeFromOutbox(queryClient, outgoing);

      if (outgoing.attachment) {
        void orpc.attachment.deleteUpload.call({ attachmentId: outgoing.attachment.id }).catch(() => {});
      }
    },
  };
}

function getSendError(error: Error) {
  // The browser's own wording for a lost connection, such as "Failed to fetch", explains nothing.
  return error instanceof TypeError ? "Check your connection." : error.message;
}
