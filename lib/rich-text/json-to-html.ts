import { baseExtensions } from "@/lib/rich-text/extensions";
import { generateHTML, type JSONContent } from "@tiptap/react";

export function convertJsonToHtml(jsonContent: JSONContent): string {
  try {
    const content = typeof jsonContent === "string" ? JSON.parse(jsonContent) : jsonContent;

    return generateHTML(content, baseExtensions);
  } catch (error) {
    console.error("Error converting JSON to HTML:", error);
    return "";
  }
}
