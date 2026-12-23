import Mention, { type MentionOptions } from "@tiptap/extension-mention";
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
  Mention,
];

type EditorExtensionOptions = { placeholder: string; suggestion: MentionOptions["suggestion"] };

export function createEditorExtensions({ placeholder, suggestion }: EditorExtensionOptions) {
  return [
    ...baseExtensions.filter((extension) => extension !== Mention),
    Mention.configure({ suggestion }),
    Placeholder.configure({ placeholder }),
  ];
}
