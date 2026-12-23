"use client";

import { MessageSquareIcon, PinIcon } from "lucide-react";
import { memo, useRef, useState } from "react";
import { AttachmentImage } from "@/components/ui/attachment-image";
import { ImageLightbox } from "@/components/ui/image-lightbox";
import { UserAvatar } from "@/components/user-avatar";
import { useCurrentUser } from "@/features/auth/providers/current-user-provider";
import { SafeContent } from "@/features/message/components/rich-text-editor/safe-content";
import { usePinMessage } from "@/features/message/hooks/use-pin-message";
import { useRowActive } from "@/features/message/hooks/use-row-active";
import { useToggleReaction } from "@/features/message/hooks/use-toggle-reaction";
import { isOutgoing, type OutgoingMessage } from "@/lib/query/outbox";
import { cn } from "@/lib/utils";
import type { Message } from "@/schemas/message";
import { DeleteMessageDialog } from "./delete-message-dialog";
import { DeletedMessage } from "./deleted-message";
import { EditMessage } from "./edit-message";
import { MessageTime } from "./message-time";
import { MessageToolbar } from "./message-toolbar";
import { OutgoingStatus } from "./outgoing-status";
import { ReactionsBar } from "./reactions-bar";

type MessageRowProps = {
  message: Message | OutgoingMessage;
  /** False for a message that follows another by the same person. */
  showAuthor: boolean;
  /** The row that Tab reaches. Arrow keys move to the others. */
  isTabStop: boolean;
  onOpenThread?: (messageId: string) => void;
};

/** A message in a channel or thread. */
export const MessageRow = memo(function MessageRow({ message, showAuthor, isTabStop, onOpenThread }: MessageRowProps) {
  const currentUser = useCurrentUser();
  const rowRef = useRef<HTMLElement>(null);
  const toggleReaction = useToggleReaction(message);
  const togglePin = usePinMessage(message);
  const { isActive, setIsMenuOpen, rowProps } = useRowActive();
  const [isEditing, setIsEditing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const stopEditing = () => {
    setIsEditing(false);
    // The editor had the focus: keep the reader's place in the list.
    rowRef.current?.focus({ preventScroll: true });
  };

  const isOwn = message.author.id === currentUser.id;
  const outgoing = isOutgoing(message) ? message : null;
  const isDeleted = message.deletedAt !== null;

  return (
    <article
      {...rowProps}
      ref={rowRef}
      data-message-id={message.id}
      tabIndex={isTabStop ? 0 : -1}
      aria-label={`Message from ${message.author.name}`}
      className={cn(
        "relative flex gap-3 px-4 py-0.5 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
        showAuthor && "mt-3",
        isActive && "bg-muted/60"
      )}
    >
      <div className="w-8 shrink-0">
        {showAuthor ? (
          <UserAvatar user={message.author} className="mt-0.5" />
        ) : (
          isActive && (
            <MessageTime date={message.createdAt} compact className="block pt-0.5 text-right text-[0.65rem]" />
          )
        )}
      </div>

      <div className={cn("min-w-0 flex-1", outgoing?.delivery === "sending" && "opacity-60")}>
        {showAuthor && (
          <div className="flex items-baseline gap-x-2">
            <span className="truncate text-sm font-semibold">{message.author.name}</span>
            <MessageTime date={message.createdAt} className="shrink-0" />
          </div>
        )}

        {isDeleted ? (
          <DeletedMessage message={message} isOwn={isOwn} />
        ) : isEditing ? (
          <div className="py-1">
            <EditMessage message={message} onClose={stopEditing} />
          </div>
        ) : (
          <>
            {message.content && <SafeContent content={message.content} />}

            {message.imageUrl && (
              <ImageLightbox src={message.imageUrl} alt={`Image from ${message.author.name}`}>
                <AttachmentImage
                  src={message.imageUrl}
                  alt={`Image from ${message.author.name}`}
                  width={512}
                  height={512}
                  className="my-1 h-auto max-h-80 w-auto max-w-full rounded-md border object-cover"
                />
              </ImageLightbox>
            )}

            {(message.editedAt || message.pinnedAt) && (
              <p className="flex items-center gap-2 text-xs text-muted-foreground">
                {message.editedAt && <span>(edited)</span>}
                {message.pinnedAt && (
                  <span className="inline-flex items-center gap-1">
                    <PinIcon aria-hidden className="size-3" />
                    Pinned
                  </span>
                )}
              </p>
            )}

            <ReactionsBar reactions={message.reactions} onToggle={toggleReaction} />
          </>
        )}

        {onOpenThread && message.replyCount > 0 && (
          <button
            type="button"
            className="mt-1 inline-flex items-center gap-1.5 rounded-sm text-xs font-medium text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
            onClick={() => onOpenThread(message.id)}
          >
            <MessageSquareIcon aria-hidden className="size-3.5" />
            {message.replyCount} {message.replyCount === 1 ? "reply" : "replies"}
          </button>
        )}

        {outgoing && <OutgoingStatus message={outgoing} />}
      </div>

      {isActive && !outgoing && !isDeleted && !isEditing && (
        <MessageToolbar
          message={message}
          canManage={isOwn}
          onReact={toggleReaction}
          onEdit={() => setIsEditing(true)}
          onDelete={() => setIsDeleting(true)}
          onTogglePin={togglePin}
          onOpenThread={onOpenThread}
          onMenuOpenChange={setIsMenuOpen}
        />
      )}

      {isOwn && !outgoing && (
        <DeleteMessageDialog message={message} open={isDeleting} onOpenChange={setIsDeleting} finalFocus={rowRef} />
      )}
    </article>
  );
});
