type RichTextNode = { type?: string; text?: unknown; content?: unknown };

/** True when a Tiptap document holds nothing but whitespace. */
export function isRichTextEmpty(node: RichTextNode): boolean {
  if (typeof node.text === "string" && node.text.trim() !== "") return false;
  if (node.type === "horizontalRule") return false;
  if (!Array.isArray(node.content)) return true;

  return node.content.every((child: RichTextNode) => isRichTextEmpty(child));
}
