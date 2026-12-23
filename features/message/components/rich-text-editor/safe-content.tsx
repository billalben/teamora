import DOMPurify from "dompurify";
import parse, { type DOMNode, domToReact, Element, Text } from "html-react-parser";
import { Fragment, memo, type ReactNode } from "react";
import { useCurrentUser } from "@/features/auth/providers/current-user-provider";
import { RICH_TEXT_CLASS } from "@/features/message/lib/rich-text-class";
import { lowlight } from "@/lib/rich-text/extensions";
import { convertJsonToHtml } from "@/lib/rich-text/json-to-html";
import type { RichText } from "@/schemas/message";

/** Renders a message's rich text. Memoized: parsing and highlighting are the slowest part of a row. */
export const SafeContent = memo(function SafeContent({ content }: { content: RichText }) {
  const { id: currentUserId } = useCurrentUser();
  const html = DOMPurify.sanitize(convertJsonToHtml(content), { ADD_ATTR: ["target"] });

  return (
    <div className={RICH_TEXT_CLASS}>
      {parse(html, { replace: (node) => highlightOwnMention(node, currentUserId) ?? highlightCodeBlock(node) })}
    </div>
  );
});

/** Makes the reader's own name stand out. */
function highlightOwnMention(node: DOMNode, currentUserId: string) {
  if (!(node instanceof Element) || node.attribs["data-type"] !== "mention") return;
  if (node.attribs["data-id"] !== currentUserId) return;

  return (
    <span data-type="mention" data-self>
      {domToReact(node.children as DOMNode[])}
    </span>
  );
}

function highlightCodeBlock(node: DOMNode) {
  if (!(node instanceof Element) || node.name !== "pre") return;

  const code = node.children.find((child): child is Element => child instanceof Element && child.name === "code");
  if (!code) return;

  const language = code.attribs.class?.match(/language-(\S+)/)?.[1];
  const source = code.children.map((child) => (child instanceof Text ? child.data : "")).join("");
  const isKnown = language && lowlight.registered(language);

  return (
    <pre>
      <code>
        {isKnown ? renderTokens(lowlight.highlight(language, source).children) : domToReact(code.children as DOMNode[])}
      </code>
    </pre>
  );
}

type Tokens = ReturnType<typeof lowlight.highlight>["children"];

function renderTokens(nodes: Tokens): ReactNode {
  return nodes.map((node, index) => {
    if (node.type === "text") return <Fragment key={index}>{node.value}</Fragment>;
    if (node.type !== "element") return null;

    return (
      <span key={index} className={(node.properties.className as string[] | undefined)?.join(" ")}>
        {renderTokens(node.children)}
      </span>
    );
  });
}
