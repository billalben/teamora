type RichTextNode = { type?: string; text?: unknown; attrs?: Record<string, unknown>; content?: unknown };

/** Nodes that hold a line of text. Their children sit next to each other. */
const LINE_NODES = ["paragraph", "heading", "codeBlock"];

/** The text of a document without formatting, one line per block. */
export function toPlainText(node: RichTextNode): string {
  if (typeof node.text === "string") return node.text;
  if (node.type === "mention") return `@${node.attrs?.label ?? ""}`;
  if (node.type === "hardBreak") return "\n";
  if (!Array.isArray(node.content)) return "";

  const isLine = LINE_NODES.includes(node.type ?? "");
  const parts = (node.content as RichTextNode[]).map(toPlainText);

  return isLine ? parts.join("") : parts.filter(Boolean).join("\n");
}
