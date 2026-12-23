import type { RichText } from "@/schemas/message";
import { isRichTextEmpty } from "./is-empty";

/** Drops blank lines at the end, such as the one the editor keeps after a code block. */
export function trimRichText(document: RichText): RichText {
  const content = document.content ?? [];
  let end = content.length;

  while (end > 1 && content[end - 1].type === "paragraph" && isRichTextEmpty(content[end - 1])) end--;

  return end === content.length ? document : { ...document, content: content.slice(0, end) };
}
