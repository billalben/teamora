import { expect, it } from "vitest";
import { isRichTextEmpty } from "@/lib/rich-text/is-empty";
import { jsonToMarkdown } from "@/lib/rich-text/json-to-md";
import { collectMentions, linkMentions } from "@/lib/rich-text/mentions";
import type { RichText } from "@/schemas/message";

const SAM = { id: "1", label: "Sam" };
const SAM_OKAFOR = { id: "2", label: "Sam Okafor" };

const mention = (attrs: object) => ({ type: "mention", attrs });
const words = (text: string, marks?: object[]) => ({ type: "text", text, ...(marks && { marks }) });
const doc = (...content: object[]) => ({ type: "doc", content: [{ type: "paragraph", content }] }) as RichText;

it("finds each person once, and ignores mentions without an ID", () => {
  const document = doc(mention(SAM), mention(SAM_OKAFOR), mention(SAM), mention({ label: "Nobody" }));

  expect(collectMentions(document)).toEqual([SAM, SAM_OKAFOR]);
});

it("treats a mention on its own as a message", () => {
  expect(isRichTextEmpty(doc(mention(SAM)))).toBe(false);
});

it("writes mentions by name in Markdown, such as for the AI", () => {
  expect(jsonToMarkdown(doc(words("Ask "), mention(SAM_OKAFOR), words(" today")))).toBe("Ask @Sam Okafor today");
});

it("links names again, but not in code or inside longer words", () => {
  const code = words("@Sam", [{ type: "code" }]);

  expect(linkMentions(doc(words("@Sam Okafor, @Sam and @Samuel "), code), [SAM, SAM_OKAFOR])).toEqual(
    doc(mention(SAM_OKAFOR), words(", "), mention(SAM), words(" and @Samuel "), code)
  );
});
