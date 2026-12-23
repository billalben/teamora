import { z } from "zod";
import { messageSchema } from "./message";

/** What someone hasn't read in a channel. */
export const channelUnreadSchema = z.object({
  channelId: z.string(),
  /** Other people's messages after `lastReadAt`. Thread replies don't count. */
  unreadCount: z.number(),
  /** Unread mentions, thread replies included. */
  mentionCount: z.number(),
  lastReadAt: z.date(),
  lastUnreadAt: z.date().nullable(),
});

export type ChannelUnread = z.infer<typeof channelUnreadSchema>;

export const mentionSchema = z.object({
  message: messageSchema,
  channelName: z.string(),
  isRead: z.boolean(),
});

export type Mention = z.infer<typeof mentionSchema>;
