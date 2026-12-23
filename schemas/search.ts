import { z } from "zod";
import { messageSchema } from "./message";
import { workspaceIdSchema } from "./workspace";

export const searchMessagesSchema = workspaceIdSchema.extend({
  /** Matches the start of each word. Without words, the filters alone decide. */
  query: z.string().max(200),
  channelId: z.string().optional(),
  authorId: z.string().optional(),
});

export const searchResultsSchema = z.object({
  /** Newest first. */
  results: z.array(z.object({ message: messageSchema, channelName: z.string() })),
  hasMore: z.boolean(),
});
