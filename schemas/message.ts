import { z } from "zod";
import { isRichTextEmpty } from "@/lib/rich-text/is-empty";
import { publicUserSchema } from "./user";

const MAX_CONTENT_LENGTH = 40_000;

/** A Tiptap document. Node contents are validated by the editor schema. */
const richTextSchema = z.looseObject({
  type: z.literal("doc"),
  content: z.array(z.looseObject({ type: z.string() })).optional(),
});

export type RichText = z.infer<typeof richTextSchema>;

export const EMPTY_RICH_TEXT: RichText = { type: "doc", content: [{ type: "paragraph" }] };

export const messageContentSchema = richTextSchema.refine(
  (content) => JSON.stringify(content).length <= MAX_CONTENT_LENGTH,
  { message: "This message is too long." }
);

/** A message needs text, an image, or both. */
export function isMessageEmpty(message: { content: RichText; hasImage: boolean }) {
  return !message.hasImage && isRichTextEmpty(message.content);
}

export const createMessageSchema = z
  .object({
    content: messageContentSchema,
    channelId: z.string().min(1, { message: "Channel ID is required" }),
    attachmentId: z.string().optional(),
    threadId: z.string().optional(),
  })
  .refine((message) => !isMessageEmpty({ content: message.content, hasImage: !!message.attachmentId }), {
    message: "Message cannot be empty.",
  });

export const updateMessageSchema = z.object({
  messageId: z.string(),
  content: messageContentSchema,
  removeImage: z.boolean().optional(),
});

export const messageIdSchema = z.object({
  messageId: z.string(),
});

export const toggleMessageReactionSchema = z.object({
  messageId: z.string(),
  emoji: z.string().min(1, { message: "Emoji is required" }).max(32),
});

export const reactionSchema = z.object({
  emoji: z.string(),
  userId: z.string(),
});

export const pinMessageSchema = messageIdSchema.extend({ isPinned: z.boolean() });

/** A message as sent to clients, over RPC and realtime alike. */
export const messageSchema = z.object({
  id: z.string(),
  channelId: z.string(),
  threadId: z.string().nullable(),
  /** Null once the message is deleted. */
  content: richTextSchema.nullable(),
  imageUrl: z.string().nullable(),
  createdAt: z.coerce.date(),
  editedAt: z.coerce.date().nullable(),
  deletedAt: z.coerce.date().nullable(),
  pinnedAt: z.coerce.date().nullable(),
  /** Deleted, with text left to bring back. Images are gone for good. */
  canRestore: z.boolean(),
  author: publicUserSchema,
  reactions: z.array(reactionSchema),
  replyCount: z.number(),
});

export type Message = z.infer<typeof messageSchema>;
export type Reaction = z.infer<typeof reactionSchema>;
