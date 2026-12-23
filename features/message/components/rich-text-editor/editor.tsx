"use client";

import { type Editor, EditorContent, useEditor } from "@tiptap/react";
import { type ClipboardEvent, type DragEvent, type ReactNode, type Ref, useImperativeHandle, useState } from "react";
import { useMentionMenu } from "@/features/message/hooks/use-mention-menu";
import { RICH_TEXT_CLASS } from "@/features/message/lib/rich-text-class";
import { createEditorExtensions } from "@/lib/rich-text/extensions";
import { cn } from "@/lib/utils";
import type { RichText } from "@/schemas/message";
import { FormattingToolbar } from "./formatting-toolbar";
import { MentionList } from "./mention-list";

export type RichTextEditorHandle = { replaceContent: (content: RichText) => void };

type RichTextEditorProps = {
  ref?: Ref<RichTextEditorHandle>;
  /** Decides who can be mentioned. */
  channelId: string;
  /** The editor owns its document afterwards: use the handle to replace it. */
  initialContent: RichText;
  onChange: (content: RichText) => void;
  onSubmit: () => void;
  onCancel?: () => void;
  onImage?: (image: File) => void;
  label: string;
  autoFocus?: boolean;
  /** Shown above the toolbar, such as an attached image. */
  attachment?: ReactNode;
  /** Starts the toolbar. */
  leadingAction?: ReactNode;
  /** Ends the toolbar, such as the send button. */
  actions: ReactNode;
};

/** Enter keeps its usual meaning where a new line is part of the content. */
function insertsNewLine(editor: Editor) {
  if (editor.isActive("codeBlock") || editor.isActive("listItem")) return true;

  const { $from } = editor.state.selection;

  // "```ts" followed by Enter opens a code block.
  return /^(```|~~~)[a-z]*$/.test($from.parent.textContent);
}

/** On touch keyboards, Enter is the only way to add a line. */
const hasTouchKeyboard = () => window.matchMedia("(pointer: coarse)").matches;

export function RichTextEditor({
  ref,
  channelId,
  initialContent,
  onChange,
  onSubmit,
  onCancel,
  onImage,
  label,
  autoFocus = false,
  attachment,
  leadingAction,
  actions,
}: RichTextEditorProps) {
  const mentionMenu = useMentionMenu(channelId);
  const [extensions] = useState(() =>
    createEditorExtensions({ placeholder: label, suggestion: mentionMenu.suggestion })
  );
  const [isDraggingFile, setIsDraggingFile] = useState(false);

  const editor = useEditor({
    // Never rendered on the server: composers wait for hydration.
    immediatelyRender: true,
    extensions,
    content: initialContent,
    autofocus: autoFocus ? "end" : false,
    onUpdate: ({ editor }) => onChange(editor.getJSON() as RichText),
    editorProps: {
      attributes: {
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": label,
        class: cn(RICH_TEXT_CLASS, "min-h-10 px-3 pt-2.5 pb-1 focus:outline-none"),
      },
      handleKeyDown: (_view, event) => {
        if (event.isComposing) return false;

        if (mentionMenu.getState().people.length > 0) {
          // Left to the suggestion itself, which closes the menu.
          if (event.key === "Escape") return false;
          if (mentionMenu.handleKey(event)) return true;
        }

        if (event.key === "Escape" && onCancel) {
          onCancel();
          return true;
        }

        if (event.key !== "Enter" || event.shiftKey) return false;

        const isForced = event.metaKey || event.ctrlKey;
        if (!isForced && (hasTouchKeyboard() || insertsNewLine(editor))) return false;

        onSubmit();
        return true;
      },
    },
  });

  useImperativeHandle(
    ref,
    () => ({
      replaceContent: (content) => {
        editor.commands.setContent(content, { emitUpdate: false });
        // Tiptap focuses on the next frame, which could take the focus back from wherever it went since.
        if (!editor.isFocused) editor.commands.focus("end");
      },
    }),
    [editor]
  );

  const handlePaste = (event: ClipboardEvent) => {
    const image = event.clipboardData.files[0];

    // Text copied from a document can carry a picture of itself: keep the text.
    if (!onImage || !image || event.clipboardData.types.includes("text/plain")) return;

    event.preventDefault();
    event.stopPropagation();
    onImage(image);
  };

  const handleDragOver = (event: DragEvent) => {
    if (!onImage || !event.dataTransfer.types.includes("Files")) return;

    event.preventDefault();
    setIsDraggingFile(true);
  };

  const handleDragLeave = (event: DragEvent) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setIsDraggingFile(false);
  };

  const handleDrop = (event: DragEvent) => {
    const image = event.dataTransfer.files[0];

    setIsDraggingFile(false);
    if (!onImage || !image) return;

    event.preventDefault();
    event.stopPropagation();
    onImage(image);
  };

  return (
    <div
      onPasteCapture={handlePaste}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDropCapture={handleDrop}
      className="relative flex w-full flex-col rounded-lg border border-input bg-card transition-colors focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/30"
    >
      <MentionList menu={mentionMenu} editor={editor} />

      <EditorContent editor={editor} className="max-h-52 overflow-y-auto" />

      {attachment && <div className="px-3 pt-1 pb-2">{attachment}</div>}

      <div className="flex items-end justify-between gap-2 p-1.5">
        <div className="flex min-w-0 flex-wrap items-center gap-0.5">
          {leadingAction}
          <FormattingToolbar editor={editor} />
        </div>

        <div className="flex shrink-0 items-center gap-2">{actions}</div>
      </div>

      {isDraggingFile && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center rounded-lg border-2 border-dashed border-primary bg-background/90 text-sm font-medium text-primary">
          Drop your image here
        </div>
      )}
    </div>
  );
}
