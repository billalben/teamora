"use client";

import { useEditor, EditorContent } from "@tiptap/react";
import { editorExtensions } from "@/lib/rich-text/extensions";
import { MenuBar } from "./menu-bar";
import type { ReactNode } from "react";
import type { RichText } from "@/schemas/message";

type RichTextEditorProps = {
  /** Initial document. The editor owns it afterwards; remount to replace it. */
  value: RichText;
  onChange: (value: RichText) => void;
  sendButton: ReactNode;
  footerLeft?: ReactNode;
};

export function RichTextEditor({ value, onChange, sendButton, footerLeft }: RichTextEditorProps) {
  const editor = useEditor({
    extensions: editorExtensions,
    content: value,
    onUpdate: ({ editor }) => onChange(editor.getJSON() as RichText),
    // Don't render immediately on the server to avoid SSR issues
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class:
          "prose prose-sm sm:prose lg:prose-lg p-3 focus:outline-none dark:prose-invert max-w-none marker:text-primary",
      },
    },
  });

  return (
    <div className="relative w-full border border-input rounded-lg overflow-hidden dark:bg-input/30 flex flex-col">
      <MenuBar editor={editor} />
      <EditorContent editor={editor} className="max-h-52 overflow-y-auto" />

      <div className="flex items-center justify-between gap-2 px-3 py-2 border-t border-input bg-card">
        <div className="min-h-8 flex items-center">{footerLeft}</div>
        <div className="shrink-0">{sendButton}</div>
      </div>
    </div>
  );
}
