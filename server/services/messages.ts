import { isRichTextEmpty } from "@/lib/rich-text/is-empty";
import { toPlainText } from "@/lib/rich-text/plain-text";
import { toSearchWords } from "@/lib/search-words";
import type { Prisma } from "@/lib/generated/prisma/client";
import type { Message, RichText } from "@/schemas/message";

export const messageSelect = {
  id: true,
  channelId: true,
  threadId: true,
  content: true,
  attachment: { select: { url: true } },
  createdAt: true,
  editedAt: true,
  deletedAt: true,
  pinnedAt: true,
  author: { select: { id: true, name: true, image: true } },
  reactions: { select: { emoji: true, userId: true }, orderBy: { createdAt: "asc" } },
  _count: { select: { replies: true } },
} satisfies Prisma.MessageSelect;

type MessageRow = Prisma.MessageGetPayload<{ select: typeof messageSelect }>;

/** The columns written whenever the content of a message is. */
export function toContentColumns(content: RichText) {
  return { content: content as Prisma.InputJsonObject, searchWords: toSearchWords(toPlainText(content)) };
}

/**
 * Shapes a row for clients. Deleted messages stay in the database so their
 * author can undo, but only ever leave the server as an empty tombstone.
 */
export function toMessage({ _count, content, attachment, ...row }: MessageRow): Message {
  return {
    ...row,
    content: row.deletedAt ? null : (content as RichText),
    imageUrl: row.deletedAt ? null : (attachment?.url ?? null),
    canRestore: row.deletedAt !== null && !isRichTextEmpty(content as RichText),
    replyCount: _count.replies,
  };
}
