"use client";

import { ImageIcon, SendIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { RichTextEditor } from "@/features/message/components/rich-text-editor/editor";
import { ImageUploadModal } from "@/features/message/components/rich-text-editor/image-upload-modal";
import { useAttachmentUpload } from "@/features/message/hooks/use-attachment-upload";
import { useSendMessage } from "@/features/message/hooks/use-send-message";
import { EMPTY_RICH_TEXT, isMessageEmpty } from "@/schemas/message";
import { AttachmentChip } from "./attachment-chip";

type MessageComposerProps = {
  channelId: string;
  /** Set to reply in a thread. */
  threadId?: string;
};

export function MessageComposer({ channelId, threadId }: MessageComposerProps) {
  const [content, setContent] = useState(EMPTY_RICH_TEXT);
  // The editor owns its document, so a new key is what clears it.
  const [editorKey, setEditorKey] = useState(0);
  const upload = useAttachmentUpload();

  const attachment = upload.stagedAttachment;

  const sendMessage = useSendMessage({
    imageUrl: attachment?.url,
    onSent: () => {
      setContent(EMPTY_RICH_TEXT);
      setEditorKey((key) => key + 1);
      upload.clearStagedAttachment();
    },
  });

  return (
    <>
      <RichTextEditor
        key={editorKey}
        value={content}
        onChange={setContent}
        sendButton={
          <Button
            type="button"
            size="sm"
            onClick={() => sendMessage.mutate({ content, channelId, threadId, attachmentId: attachment?.id })}
            disabled={sendMessage.isPending || isMessageEmpty({ content, hasImage: !!attachment })}
          >
            <SendIcon className="size-4 mr-1" />
            Send
          </Button>
        }
        footerLeft={
          attachment ? (
            <AttachmentChip
              url={attachment.url}
              fileName={attachment.name}
              onRemoveImage={upload.removeStagedAttachment}
              isRemoving={upload.isRemovingAttachment}
            />
          ) : (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={sendMessage.isPending}
              onClick={() => upload.handleModal(true)}
            >
              <ImageIcon className="size-4 mr-1" />
              Attach
            </Button>
          )
        }
      />

      <ImageUploadModal
        isOpen={upload.isOpen}
        handleModal={upload.handleModal}
        onUploadComplete={upload.onUploadComplete}
        isUploading={upload.isUploading}
        handleStartUpload={upload.handleUploadStart}
        handleUploadError={upload.handleUploadError}
      />
    </>
  );
}
