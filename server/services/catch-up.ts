import { jsonToMarkdown } from "@/lib/rich-text/json-to-md";
import type { CatchUpMetadata } from "@/schemas/ai";
import type { RichText } from "@/schemas/message";
import { prisma } from "@/server/prisma";

/** Bounds what a catch-up costs. The newest messages matter most. */
const MAX_MESSAGES = 150;
const MAX_LENGTH = 40_000;

/** What was said in a channel since a moment, replies included, numbered so the AI can refer to it. */
export async function loadMissedMessages(channelId: string, since: Date) {
  // Deleted messages must never reach the model.
  const messages = await prisma.message.findMany({
    where: { channelId, createdAt: { gt: since }, deletedAt: null },
    select: {
      id: true,
      channelId: true,
      threadId: true,
      content: true,
      createdAt: true,
      author: { select: { name: true } },
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: MAX_MESSAGES + 1,
  });

  const entries: { source: CatchUpMetadata["sources"][number]; text: string }[] = [];
  let length = 0;

  for (const { id, threadId, content, createdAt, author } of messages.slice(0, MAX_MESSAGES)) {
    const heading = `${author.name} - ${createdAt.toISOString()}${threadId ? " (reply in a thread)" : ""}`;
    const text = `${heading}\n${jsonToMarkdown(content as RichText) || "(an image)"}`;

    length += text.length;
    if (length > MAX_LENGTH && entries.length > 0) break;

    entries.push({ source: { id, channelId, threadId }, text });
  }

  entries.reverse();

  return {
    transcript: entries.map(({ text }, index) => `[${index + 1}] ${text}`).join("\n\n"),
    sources: entries.map(({ source }) => source),
    isPartial: entries.length < messages.length,
  };
}
