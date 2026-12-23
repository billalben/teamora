"use client";

import { memo, type ReactNode, useState } from "react";
import { AttachmentImage } from "@/components/ui/attachment-image";
import { ImageLightbox } from "@/components/ui/image-lightbox";
import { UserAvatar } from "@/components/user-avatar";
import { useCurrentUser } from "@/features/auth/providers/current-user-provider";
import { SafeContent } from "@/features/message/components/rich-text-editor/safe-content";
import type { Message } from "@/schemas/message";
import { DeletedMessagePlaceholder } from "./deleted-message-placeholder";
import { EditMessage } from "./edit-message";
import { MessageHoverToolbar } from "./message-hover-toolbar";
import { ReactionsBar } from "./reactions-bar";

const timestampFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" });

type MessageRowProps = {
  message: Message;
  onOpenThread?: (messageId: string) => void;
  /** Shown under the message, such as the reply count. */
  footer?: ReactNode;
};

/** A message in a channel or thread. */
export const MessageRow = memo(function MessageRow({ message, onOpenThread, footer }: MessageRowProps) {
  const currentUser = useCurrentUser();
  const [isEditing, setIsEditing] = useState(false);

  const isOwn = message.author.id === currentUser.id;

  return (
    <div className="group relative flex gap-3 rounded-lg p-2 hover:bg-muted/50">
      <UserAvatar user={message.author} />

      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex items-baseline gap-x-2">
          <span className="truncate text-sm font-medium">{message.author.name}</span>
          <span className="shrink-0 text-xs text-muted-foreground">
            <time dateTime={message.createdAt.toISOString()}>{timestampFormat.format(message.createdAt)}</time>
            {message.editedAt && !message.deletedAt && <span className="ml-1 italic">(edited)</span>}
          </span>
        </div>

        {message.deletedAt ? (
          <DeletedMessagePlaceholder message={message} canUndo={isOwn} />
        ) : isEditing ? (
          <EditMessage message={message} onClose={() => setIsEditing(false)} />
        ) : (
          <>
            {message.content && (
              <SafeContent
                content={message.content}
                className="prose max-w-none text-sm wrap-break-word marker:text-primary dark:prose-invert"
              />
            )}

            {message.imageUrl && (
              <ImageLightbox src={message.imageUrl} alt="Attachment">
                <AttachmentImage
                  src={message.imageUrl}
                  alt="Attachment"
                  width={512}
                  height={512}
                  className="max-h-80 w-auto max-w-full rounded-md object-cover"
                />
              </ImageLightbox>
            )}

            <ReactionsBar message={message} />
          </>
        )}

        {footer}
      </div>

      {!message.deletedAt && !isEditing && (
        <MessageHoverToolbar
          message={message}
          canManage={isOwn}
          onEdit={() => setIsEditing(true)}
          onOpenThread={onOpenThread}
        />
      )}
    </div>
  );
});
