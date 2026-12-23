"use client";

import { memo, useState } from "react";
import { SafeContent } from "@/features/message/components/rich-text-editor/safe-content";
import { AttachmentImage } from "@/components/ui/attachment-image";
import { getAvatar } from "@/lib/get-avatar";
import Image from "next/image";
import { ReactionsBar } from "@/features/message/components/reactions-bar";
import { groupReactions } from "@/features/message/lib/group-reactions";
import { MessageWithCount } from "@/lib/query/message-cache";
import { KindeUser } from "@kinde-oss/kinde-auth-nextjs/types";
import { isMessageEdited } from "@/lib/utils";
import { MessageHoverToolbar } from "@/features/message/components/message-hover-toolbar";
import { EditMessage } from "@/features/message/components/edit-message";
import { ImageLightbox } from "@/components/ui/image-lightbox";
import { DeletedMessagePlaceholder } from "@/features/message/components/deleted-message-placeholder";

type ThreadReplyProps = {
  message: MessageWithCount;
  selectedThreadId: string;
  user: KindeUser<Record<string, unknown>>;
};

export const ThreadReply = memo(function ThreadReply({ message, selectedThreadId, user }: ThreadReplyProps) {
  const [isEditing, setIsEditing] = useState(false);

  const groupedReactions = groupReactions(message.messageReactions ?? [], user.id ?? "");
  const canEdit = user.id === message.authorId;
  const handleEdit = () => {
    setIsEditing((prev) => !prev);
  };

  return (
    <div className="relative flex gap-3 rounded-lg p-2 group hover:bg-muted/50">
      <Image
        src={getAvatar({ email: message.authorEmail, picture: message.authorAvatarUrl })}
        alt={message.authorName}
        width={32}
        height={32}
        className="rounded-full size-8 shrink-0"
      />
      <div className="flex-1 space-y-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">{message.authorName}</span>
          <span className="text-xs text-muted-foreground">
            {new Intl.DateTimeFormat("en-US", { dateStyle: "short", timeStyle: "short" }).format(message.createdAt)}
            {isMessageEdited(message.createdAt, message.updatedAt) && <span className="ml-1 italic">(edited)</span>}
          </span>
        </div>

        {message.deletedAt ? (
          <DeletedMessagePlaceholder message={message} canUndo={canEdit} />
        ) : isEditing ? (
          <EditMessage message={message} onCancel={() => setIsEditing(false)} onSave={() => setIsEditing(false)} />
        ) : (
          <>
            <SafeContent
              className="text-sm text-muted-foreground prose dark:prose-invert max-w-none marker:text-primary"
              content={JSON.parse(message.content)}
            />

            {message.imageUrl && (
              <ImageLightbox src={message.imageUrl} alt={message.content}>
                <AttachmentImage
                  src={message.imageUrl}
                  alt={message.content}
                  width={512}
                  height={512}
                  className="rounded-md object-contain max-h-96 w-auto"
                />
              </ImageLightbox>
            )}

            <ReactionsBar
              context={{ type: "thread", threadId: selectedThreadId }}
              messageId={message.id}
              userId={user.id}
              reactions={groupedReactions}
            />
          </>
        )}
      </div>

      <MessageHoverToolbar message={message} canEdit={canEdit} onEdit={handleEdit} showThreadButton={false} />
    </div>
  );
});
