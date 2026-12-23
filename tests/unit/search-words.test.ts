import { describe, expect, it } from "vitest";
import { toPlainText } from "@/lib/rich-text/plain-text";
import { matchesSearch, toSearchWords } from "@/lib/search-words";

it("splits text into plain, unique words", () => {
  expect(toSearchWords("Résumé: offline-mode, OFFLINE & v2.1!")).toEqual(["resume", "offline", "mode", "v2", "1"]);
  expect(toSearchWords("🎉 …")).toEqual([]);
});

it("matches the start of every word", () => {
  expect(matchesSearch("launch-offline-mode", "off lau")).toBe(true);
  expect(matchesSearch("launch-offline-mode", "line")).toBe(false);
  expect(matchesSearch("anything", " ")).toBe(true);
});

describe("toPlainText", () => {
  const words = (value: string) => ({ type: "text", text: value });

  it("keeps formatted words together and blocks apart", () => {
    const document = {
      type: "doc",
      content: [
        { type: "paragraph", content: [words("un"), { ...words("bold"), marks: [{ type: "bold" }] }] },
        {
          type: "bulletList",
          content: [{ type: "listItem", content: [{ type: "paragraph", content: [words("one")] }] }],
        },
        { type: "paragraph", content: [words("Hi "), { type: "mention", attrs: { id: "1", label: "Sam" } }] },
      ],
    };

    expect(toPlainText(document)).toBe("unbold\none\nHi @Sam");
  });
});
