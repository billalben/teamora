"use client";

import type { RefObject } from "react";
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
import { useOptimisticMessage } from "@/features/message/hooks/use-optimistic-message";
import { orpc } from "@/lib/orpc";
import { isRichTextEmpty } from "@/lib/rich-text/is-empty";
import type { Message } from "@/schemas/message";

type DeleteMessageDialogProps = {
  message: Message;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Focused once the dialog closes. */
  finalFocus: RefObject<HTMLElement | null>;
};

export function DeleteMessageDialog({ message, open, onOpenChange, finalFocus }: DeleteMessageDialogProps) {
  const hasText = !!message.content && !isRichTextEmpty(message.content);

  const { mutate: deleteMessage } = useOptimisticMessage<void, Message>(message, {
    mutationFn: () => orpc.message.delete.call({ messageId: message.id }),
    apply: (current) => ({
      ...current,
      content: null,
      imageUrl: null,
      deletedAt: new Date(),
      canRestore: hasText,
    }),
    settle: (_current, deleted) => deleted,
  });

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent finalFocus={finalFocus}>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this message?</AlertDialogTitle>
          <AlertDialogDescription>
            {hasText ? "Others will no longer see it. You can undo this." : "Others will no longer see it."}
            {message.imageUrl && " Its image is deleted permanently."}
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={() => {
              deleteMessage();
              onOpenChange(false);
            }}
          >
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
