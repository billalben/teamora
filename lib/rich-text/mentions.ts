import type { RichText } from "@/schemas/message";

type RichTextNode = {
  type?: string;
  text?: unknown;
  attrs?: Record<string, unknown>;
  marks?: { type?: string }[];
  content?: unknown;
};

export type MentionedPerson = { id: string; label: string };

/** Everyone named in a document, once each. The author wrote it, so check the IDs before using them. */
export function collectMentions(node: RichTextNode, found = new Map<string, MentionedPerson>()): MentionedPerson[] {
  const { id, label } = node.attrs ?? {};

  if (node.type === "mention" && typeof id === "string") {
    found.set(id, { id, label: typeof label === "string" ? label : id });
  }

  if (Array.isArray(node.content)) {
    for (const child of node.content as RichTextNode[]) collectMentions(child, found);
  }

  return [...found.values()];
}

/** Turns "@Name" back into mentions, after a document has been through Markdown. */
export function linkMentions(document: RichText, people: MentionedPerson[]): RichText {
  if (people.length === 0) return document;

  // Longest first, so "@Sam Okafor" isn't taken for "@Sam".
  const byName = new Map(people.toSorted((a, b) => b.label.length - a.label.length).map((p) => [`@${p.label}`, p]));
  const pattern = new RegExp(
    `(${[...byName.keys()].map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})(?![\\p{L}\\p{N}])`,
    "u"
  );

  const link = (node: RichTextNode): RichTextNode[] => {
    if (node.type === "codeBlock" || node.marks?.some(({ type }) => type === "code")) return [node];

    if (typeof node.text === "string") {
      return node.text
        .split(pattern)
        .filter(Boolean)
        .map((text) => {
          const person = byName.get(text);

          return person ? { type: "mention", attrs: person } : { ...node, text };
        });
    }

    return [Array.isArray(node.content) ? { ...node, content: node.content.flatMap(link) } : node];
  };

  return link(document)[0] as RichText;
}
