import StarterKit from "@tiptap/starter-kit";
import TextAlign from "@tiptap/extension-text-align";
import { common, createLowlight } from "lowlight";
import CodeBlock from "@tiptap/extension-code-block-lowlight";
import { Placeholder } from "@tiptap/extensions/placeholder";

/** Highlights the 37 most common languages; the full set is far larger to load. */
export const lowlight = createLowlight(common);

export const baseExtensions = [
  StarterKit.configure({ codeBlock: false }),
  TextAlign.configure({ types: ["paragraph", "heading"] }),
  CodeBlock.configure({ lowlight }),
];

export function createEditorExtensions(placeholder: string) {
  return [...baseExtensions, Placeholder.configure({ placeholder })];
}
