"use client";

import { Loader2Icon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { RichTextEditor } from "@/features/message/components/rich-text-editor/editor";
import { useOptimisticMessage } from "@/features/message/hooks/use-optimistic-message";
import { orpc } from "@/lib/orpc";
import { trimRichText } from "@/lib/rich-text/trim";
import { EMPTY_RICH_TEXT, isMessageEmpty, type Message } from "@/schemas/message";
import { AttachmentChip } from "./attachment-chip";

type EditMessageProps = {
  message: Message;
  onClose: () => void;
};

export function EditMessage({ message, onClose }: EditMessageProps) {
  const [content, setContent] = useState(message.content ?? EMPTY_RICH_TEXT);
  const [imageUrl, setImageUrl] = useState(message.imageUrl);

  // Stays open until saved, so nothing typed is lost if saving fails.
  const { mutate: save, isPending } = useOptimisticMessage<void, Message>(message, {
    mutationFn: () =>
      orpc.message.update.call({ messageId: message.id, content: trimRichText(content), removeImage: !imageUrl }),
    apply: (current) => ({ ...current, content: trimRichText(content), imageUrl, editedAt: new Date() }),
    settle: (_current, updated) => updated,
    onSuccess: onClose,
  });

  const canSave = !isPending && !isMessageEmpty({ content, hasImage: !!imageUrl });

  const handleSave = () => {
    if (canSave) save();
  };

  return (
    <RichTextEditor
      channelId={message.channelId}
      initialContent={content}
      onChange={setContent}
      onSubmit={handleSave}
      onCancel={onClose}
      label="Edit message"
      autoFocus
      attachment={imageUrl && <AttachmentChip url={imageUrl} onRemove={() => setImageUrl(null)} />}
      actions={
        <>
          <Button type="button" size="sm" variant="ghost" onClick={onClose} disabled={isPending}>
            Cancel
          </Button>
          <Button type="button" size="sm" disabled={!canSave} onClick={handleSave}>
            {isPending && <Loader2Icon className="animate-spin" />}
            Save
          </Button>
        </>
      }
    />
  );
}
