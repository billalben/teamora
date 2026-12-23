import { toSearchWords } from "@/lib/search-words";

export type TextPart = { text: string; isMatch: boolean };

/** How much to keep before the first match. */
const LEAD_LENGTH = 40;

/** Splits text around the words that a search matched. */
export function splitMatches(text: string, query: string): TextPart[] {
  const starts = toSearchWords(query);

  return text
    .split(/([\p{L}\p{N}\p{M}]+)/u)
    .filter(Boolean)
    .map((part) => ({
      text: part,
      isMatch: toSearchWords(part).some((word) => starts.some((start) => word.startsWith(start))),
    }));
}

/** One line of a message, starting near its first match. */
export function createExcerpt(text: string, query: string): TextPart[] {
  const parts = splitMatches(text.replace(/\s+/g, " ").trim(), query);
  const firstMatch = parts.findIndex(({ isMatch }) => isMatch);

  let start = Math.max(firstMatch, 0);
  for (let length = 0; start > 0; start--) {
    length += parts[start - 1].text.length;
    if (length > LEAD_LENGTH) break;
  }

  // Start with a word, not with the punctuation before it.
  while (start > 0 && start < firstMatch && toSearchWords(parts[start].text).length === 0) start++;

  return start > 0 ? [{ text: "…", isMatch: false }, ...parts.slice(start)] : parts;
}
