import { baseExtensions } from "@/lib/rich-text/extensions";
import { generateHTML, type JSONContent } from "@tiptap/react";

export function convertJsonToHtml(jsonContent: JSONContent): string {
  try {
    return generateHTML(jsonContent, baseExtensions);
  } catch (error) {
    console.error("Error converting JSON to HTML:", error);
    return "";
  }
}
