import type { JSONContent } from "@tiptap/react";
import { baseExtensions } from "@/lib/rich-text/extensions";
import { renderToMarkdown } from "@tiptap/static-renderer/pm/markdown";

function normalizeWhiteSpace(text: string) {
  return text.replace(/\s+/g, " ").trim();
}

export function jsonToMarkdown(content: JSONContent) {
  const markdown = renderToMarkdown({
    extensions: baseExtensions,
    content,
  });

  return normalizeWhiteSpace(markdown);
}
