"use client";

import { MessageSquareTextIcon, PencilIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Message } from "@/schemas/message";
import { DeleteMessageButton } from "./delete-message-button";

type MessageHoverToolbarProps = {
  message: Message;
  canManage: boolean;
  onEdit: () => void;
  onOpenThread?: (messageId: string) => void;
};

export function MessageHoverToolbar({ message, canManage, onEdit, onOpenThread }: MessageHoverToolbarProps) {
  if (!canManage && !onOpenThread) return null;

  return (
    <div className="absolute -top-3 -right-2 flex items-center gap-1 rounded-md border bg-popover px-1.5 py-1 opacity-0 shadow-sm transition-opacity group-hover:opacity-100 focus-within:opacity-100">
      {canManage && (
        <>
          <Button variant="ghost" size="icon" onClick={onEdit} aria-label="Edit message">
            <PencilIcon className="size-4" />
          </Button>

          <DeleteMessageButton message={message} />
        </>
      )}

      {onOpenThread && (
        <Button variant="ghost" size="icon" onClick={() => onOpenThread(message.id)} aria-label="Open thread">
          <MessageSquareTextIcon className="size-4" />
        </Button>
      )}
    </div>
  );
}
