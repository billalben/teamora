"use client";

import {
  LinkIcon,
  MessageSquareTextIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PinIcon,
  PinOffIcon,
  Trash2Icon,
} from "lucide-react";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { IconButton } from "@/components/icon-button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { messagePath } from "@/features/message/lib/message-link";
import type { Message } from "@/schemas/message";
import { EmojiReaction } from "./emoji-reaction";

const QUICK_REACTIONS = ["👍", "❤️", "🎉"];

type MessageToolbarProps = {
  message: Message;
  canManage: boolean;
  onReact: (emoji: string) => void;
  onEdit: () => void;
  onDelete: () => void;
  onTogglePin: () => void;
  onOpenThread?: (messageId: string) => void;
  /** Keeps the toolbar in place while one of its menus is open. */
  onMenuOpenChange: (open: boolean) => void;
};

export function MessageToolbar({
  message,
  canManage,
  onReact,
  onEdit,
  onDelete,
  onTogglePin,
  onOpenThread,
  onMenuOpenChange,
}: MessageToolbarProps) {
  const { workspaceId } = useParams<{ workspaceId: string }>();

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(new URL(messagePath(workspaceId, message), window.location.origin).href);
      toast.success("Link copied");
    } catch {
      toast.error("We couldn't copy the link.");
    }
  };

  return (
    <div
      role="toolbar"
      aria-label="Message actions"
      className="absolute -top-4 right-4 z-10 flex items-center gap-0.5 rounded-lg border bg-popover p-0.5 shadow-sm pointer-coarse:[&_button]:size-9"
    >
      {QUICK_REACTIONS.map((emoji) => (
        <IconButton key={emoji} label={`React with ${emoji}`} size="icon-sm" onClick={() => onReact(emoji)}>
          <span aria-hidden>{emoji}</span>
        </IconButton>
      ))}

      <EmojiReaction onSelectEmoji={onReact} onOpenChange={onMenuOpenChange} />

      {onOpenThread && (
        <IconButton label="Reply in thread" size="icon-sm" onClick={() => onOpenThread(message.id)}>
          <MessageSquareTextIcon />
        </IconButton>
      )}

      <DropdownMenu onOpenChange={onMenuOpenChange}>
        <DropdownMenuTrigger
          render={
            <IconButton label="More actions" size="icon-sm">
              <MoreHorizontalIcon />
            </IconButton>
          }
        />

        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuItem onClick={copyLink}>
            <LinkIcon />
            Copy link
          </DropdownMenuItem>
          <DropdownMenuItem onClick={onTogglePin}>
            {message.pinnedAt ? <PinOffIcon /> : <PinIcon />}
            {message.pinnedAt ? "Unpin message" : "Pin message"}
          </DropdownMenuItem>

          {canManage && (
            <>
              <DropdownMenuItem onClick={onEdit}>
                <PencilIcon />
                Edit message
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onClick={onDelete}>
                <Trash2Icon />
                Delete message
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
