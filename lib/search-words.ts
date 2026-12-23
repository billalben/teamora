/** Postgres refuses longer ones, and nobody searches for them. */
const MAX_WORD_LENGTH = 64;

/** Lowercase and without accents, so "Résumé" and "resume" are the same word. */
const normalize = (value: string) => value.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase();

/** The words of a text as they are searched for, once each. */
export function toSearchWords(text: string) {
  const words = normalize(text).match(/[\p{L}\p{N}]+/gu) ?? [];

  return [...new Set(words.map((word) => word.slice(0, MAX_WORD_LENGTH)))];
}

/** True when every word of the query starts a word of the text. */
export function matchesSearch(text: string, query: string) {
  const words = toSearchWords(text);

  return toSearchWords(query).every((start) => words.some((word) => word.startsWith(start)));
}
