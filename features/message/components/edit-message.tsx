"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2Icon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useChannelRealtime } from "@/features/channel/providers/channel-realtime-provider";
import { RichTextEditor } from "@/features/message/components/rich-text-editor/editor";
import { orpc } from "@/lib/orpc";
import { setMessage, snapshotMessages, updateMessage } from "@/lib/query/message-cache";
import { EMPTY_RICH_TEXT, isMessageEmpty, type Message } from "@/schemas/message";
import { AttachmentChip } from "./attachment-chip";

type EditMessageProps = {
  message: Message;
  onClose: () => void;
};

export function EditMessage({ message, onClose }: EditMessageProps) {
  const queryClient = useQueryClient();
  const { sendEvent } = useChannelRealtime();
  const [content, setContent] = useState(message.content ?? EMPTY_RICH_TEXT);
  const [imageUrl, setImageUrl] = useState(message.imageUrl);

  const updateMutation = useMutation(
    orpc.message.update.mutationOptions({
      onMutate: async () => {
        const rollback = await snapshotMessages(queryClient, message);

        updateMessage(queryClient, message, (current) => ({ ...current, content, imageUrl, editedAt: new Date() }));

        return { rollback };
      },
      onError: (error, _variables, context) => {
        context?.rollback();
        toast.error(error.message);
      },
      onSuccess: (updated) => {
        setMessage(queryClient, updated);
        sendEvent({ type: "message:updated", payload: { message: updated } });
        onClose();
      },
    })
  );

  return (
    <RichTextEditor
      value={content}
      onChange={setContent}
      footerLeft={imageUrl && <AttachmentChip url={imageUrl} onRemoveImage={() => setImageUrl(null)} />}
      sendButton={
        <div className="flex items-center gap-2">
          <Button type="button" size="sm" variant="secondary" onClick={onClose} disabled={updateMutation.isPending}>
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={updateMutation.isPending || isMessageEmpty({ content, imageUrl })}
            onClick={() => updateMutation.mutate({ messageId: message.id, content, imageUrl })}
          >
            {updateMutation.isPending ? <Loader2Icon className="size-4 animate-spin" /> : "Save"}
          </Button>
        </div>
      }
    />
  );
}
