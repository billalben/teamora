import type { JSONContent } from "@tiptap/react";
import { baseExtensions } from "@/lib/rich-text/extensions";
import { renderToMarkdown } from "@tiptap/static-renderer/pm/markdown";

export function jsonToMarkdown(content: JSONContent) {
  const markdown = renderToMarkdown({
    extensions: baseExtensions,
    content,
    options: {
      nodeMapping: {
        mention: ({ node }) => `@${node.attrs.label ?? node.attrs.id}`,
      },
    },
  });

  return markdown.trim();
}
