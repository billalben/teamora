import { expect, it } from "vitest";
import { jsonToMarkdown } from "@/lib/rich-text/json-to-md";

const paragraph = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });
const listItem = (text: string) => ({ type: "listItem", content: [paragraph(text)] });

it("keeps the structure of lists and code for the model", () => {
  const markdown = jsonToMarkdown({
    type: "doc",
    content: [
      paragraph("Steps:"),
      { type: "bulletList", content: [listItem("Build"), listItem("Ship")] },
      { type: "codeBlock", attrs: { language: "ts" }, content: [{ type: "text", text: "if (ok) {\n  ship();\n}" }] },
    ],
  });

  expect(markdown).toMatch(/^Steps:\n/);
  expect(markdown).toMatch(/^- Build\n+- Ship$/m);
  expect(markdown).toContain("if (ok) {\n  ship();\n}");
});
