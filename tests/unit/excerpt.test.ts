import { expect, it } from "vitest";
import { createExcerpt, splitMatches } from "@/features/message/lib/excerpt";

const show = (parts: { text: string; isMatch: boolean }[]) =>
  parts.map(({ text, isMatch }) => (isMatch ? `<${text}>` : text)).join("");

it("marks whole words that match, whatever their case or accents", () => {
  expect(show(splitMatches("The Résumé, resumed offline", "resume OFF"))).toBe("The <Résumé>, <resumed> <offline>");
  expect(show(splitMatches("Nothing here", ""))).toBe("Nothing here");
});

it("starts near the first match, on one line", () => {
  const text = `${"word ".repeat(50)}\n\nneedle in a haystack`;

  expect(show(createExcerpt(text, "needle"))).toMatch(/^…(word ){1,8}<needle> in a haystack$/);
  expect(show(createExcerpt("A  short\nneedle", "needle"))).toBe("A short <needle>");
});
