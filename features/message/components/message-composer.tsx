"use client";

import { ImageIcon, SendHorizontalIcon } from "lucide-react";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { toast } from "sonner";
import { IconButton } from "@/components/icon-button";
import { useCurrentUser } from "@/features/auth/providers/current-user-provider";
import { RichTextEditor, type RichTextEditorHandle } from "@/features/message/components/rich-text-editor/editor";
import { useImageUpload } from "@/features/message/hooks/use-image-upload";
import { useSendMessage } from "@/features/message/hooks/use-send-message";
import {
  type Draft,
  draftKey,
  EMPTY_DRAFT,
  loadDraft,
  mergeDrafts,
  onReturnToComposer,
  saveDraft,
} from "@/features/message/lib/drafts";
import { useTyping } from "@/features/channel/providers/channel-realtime-provider";
import { useIsHydrated } from "@/hooks/use-is-hydrated";
import { orpc } from "@/lib/orpc";
import { isRichTextEmpty } from "@/lib/rich-text/is-empty";
import { isMessageEmpty } from "@/schemas/message";
import { AttachmentChip } from "./attachment-chip";

type MessageComposerProps = {
  channelId: string;
  /** Set to reply in a thread. */
  threadId?: string;
  label: string;
};

export function MessageComposer(props: MessageComposerProps) {
  const { id: userId } = useCurrentUser();
  const isHydrated = useIsHydrated();
  const key = draftKey({ userId, ...props });

  // Drafts are stored in the browser, so the server can only hold the space.
  if (!isHydrated) return <div className="h-21 rounded-lg border border-input bg-card" />;

  return <Composer key={key} storageKey={key} {...props} />;
}

function Composer({ storageKey, channelId, threadId, label }: MessageComposerProps & { storageKey: string }) {
  const editorRef = useRef<RichTextEditorHandle>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState(() => loadDraft(storageKey));
  const { notifyTyping } = useTyping();
  const { send } = useSendMessage({ channelId, threadId: threadId ?? null });
  const { uploadImage, preview } = useImageUpload((attachment) => setDraft((current) => ({ ...current, attachment })));

  const { content, attachment } = draft;
  const canSend = !preview && !isMessageEmpty({ content, hasImage: !!attachment });

  useEffect(() => saveDraft(storageKey, draft), [storageKey, draft]);

  const replaceDraft = (next: Draft) => {
    setDraft(next);
    editorRef.current?.replaceContent(next.content);
  };

  const restoreDraft = useEffectEvent((failed: Draft) => replaceDraft(mergeDrafts(failed, draft)));

  useEffect(() => onReturnToComposer(storageKey, (failed) => restoreDraft(failed)), [storageKey]);

  const handleSubmit = () => {
    if (!canSend) return;

    send(draft);
    replaceDraft(EMPTY_DRAFT);
  };

  const handleImage = (image: File) => {
    if (attachment || preview) {
      toast.error("You can attach one image per message.");
      return;
    }

    void uploadImage(image);
  };

  const removeAttachment = () => {
    if (!attachment) return;

    setDraft({ ...draft, attachment: null });
    // Nothing for the user to do if this fails: the image is already out of the message.
    void orpc.attachment.deleteUpload.call({ attachmentId: attachment.id }).catch(() => {});
  };

  return (
    <RichTextEditor
      ref={editorRef}
      channelId={channelId}
      initialContent={content}
      onChange={(next) => {
        setDraft((current) => ({ ...current, content: next }));
        if (!isRichTextEmpty(next)) notifyTyping(threadId ?? null);
      }}
      onSubmit={handleSubmit}
      onImage={handleImage}
      label={label}
      attachment={
        preview ? (
          <AttachmentChip url={preview.url} fileName={preview.name} />
        ) : (
          attachment && <AttachmentChip url={attachment.url} fileName={attachment.name} onRemove={removeAttachment} />
        )
      }
      leadingAction={
        <>
          <IconButton
            label="Attach an image"
            size="icon-sm"
            className="text-muted-foreground"
            disabled={!!attachment || !!preview}
            onClick={() => fileInputRef.current?.click()}
          >
            <ImageIcon />
          </IconButton>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(event) => {
              const image = event.target.files?.[0];

              if (image) handleImage(image);
              // Lets the same file be picked again.
              event.target.value = "";
            }}
          />
        </>
      }
      actions={
        <IconButton label="Send message" variant="default" disabled={!canSend} onClick={handleSubmit}>
          <SendHorizontalIcon />
        </IconButton>
      }
    />
  );
}
