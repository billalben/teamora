type RichTextNode = { type?: string; text?: unknown; content?: unknown };

/** Nodes that say something without any text of their own. */
const STANDALONE_NODES = ["horizontalRule", "mention"];

/** True when a Tiptap document holds nothing but whitespace. */
export function isRichTextEmpty(node: RichTextNode): boolean {
  if (typeof node.text === "string" && node.text.trim() !== "") return false;
  if (node.type && STANDALONE_NODES.includes(node.type)) return false;
  if (!Array.isArray(node.content)) return true;

  return node.content.every((child: RichTextNode) => isRichTextEmpty(child));
}
