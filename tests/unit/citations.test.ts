import { expect, it } from "vitest";
import { linkCitations } from "@/features/ai/lib/citations";

const hrefs = ["/one", "/two"];

it("links numbers to their sources, alone or in groups", () => {
  expect(linkCitations("Fixed [1]. Moved [1][2], [1, 2].", hrefs)).toBe(
    "Fixed [1](/one). Moved [1](/one) [2](/two), [1](/one) [2](/two)."
  );
});

it("drops numbers that don't exist, and leaves other brackets and links alone", () => {
  expect(linkCitations("Fixed [0] [3]. See [docs] and [1](https://example.test).", hrefs)).toBe(
    "Fixed. See [docs] and [1](https://example.test)."
  );
});
