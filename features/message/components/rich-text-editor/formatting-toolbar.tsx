import { type Editor, useEditorState } from "@tiptap/react";
import {
  BoldIcon,
  CodeIcon,
  ItalicIcon,
  ListIcon,
  ListOrderedIcon,
  type LucideIcon,
  SquareCodeIcon,
  StrikethroughIcon,
} from "lucide-react";
import { Toggle } from "@/components/ui/toggle";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ComposeAssistant } from "@/features/ai/components/compose-assistant";
import { markdownToJson } from "@/lib/rich-text/md-to-json";
import { collectMentions, linkMentions } from "@/lib/rich-text/mentions";
import type { RichText } from "@/schemas/message";

const FORMATS: { name: string; label: string; icon: LucideIcon; toggle: (editor: Editor) => void }[] = [
  { name: "bold", label: "Bold", icon: BoldIcon, toggle: (editor) => editor.chain().focus().toggleBold().run() },
  {
    name: "italic",
    label: "Italic",
    icon: ItalicIcon,
    toggle: (editor) => editor.chain().focus().toggleItalic().run(),
  },
  {
    name: "strike",
    label: "Strikethrough",
    icon: StrikethroughIcon,
    toggle: (editor) => editor.chain().focus().toggleStrike().run(),
  },
  { name: "code", label: "Code", icon: CodeIcon, toggle: (editor) => editor.chain().focus().toggleCode().run() },
  {
    name: "codeBlock",
    label: "Code block",
    icon: SquareCodeIcon,
    toggle: (editor) => editor.chain().focus().toggleCodeBlock().run(),
  },
  {
    name: "bulletList",
    label: "Bulleted list",
    icon: ListIcon,
    toggle: (editor) => editor.chain().focus().toggleBulletList().run(),
  },
  {
    name: "orderedList",
    label: "Numbered list",
    icon: ListOrderedIcon,
    toggle: (editor) => editor.chain().focus().toggleOrderedList().run(),
  },
];

export function FormattingToolbar({ editor }: { editor: Editor }) {
  const { active, isEmpty } = useEditorState({
    editor,
    selector: ({ editor }) => ({
      active: FORMATS.filter(({ name }) => editor.isActive(name)).map(({ name }) => name),
      isEmpty: editor.isEmpty,
    }),
  });

  return (
    <div role="group" aria-label="Formatting" className="flex flex-wrap items-center gap-0.5">
      {FORMATS.map(({ name, label, icon: Icon, toggle }) => (
        <Tooltip key={name}>
          <TooltipTrigger
            render={
              <Toggle
                size="sm"
                aria-label={label}
                pressed={active.includes(name)}
                onPressedChange={() => toggle(editor)}
                className="px-0 text-muted-foreground aria-pressed:bg-accent aria-pressed:text-accent-foreground"
              >
                <Icon />
              </Toggle>
            }
          />
          <TooltipContent>{label}</TooltipContent>
        </Tooltip>
      ))}

      <ComposeAssistant
        getContent={() => editor.getJSON() as RichText}
        onAccept={(markdown) => {
          // Markdown only keeps the names of the people mentioned.
          const mentioned = collectMentions(editor.getJSON());
          const content = linkMentions(markdownToJson(markdown) as RichText, mentioned);

          editor.chain().setContent(content, { emitUpdate: true }).focus("end").run();
        }}
        disabled={isEmpty}
      />
    </div>
  );
}
