import { z } from "zod";
import { channelIdSchema } from "./channel";

export const catchUpSchema = channelIdSchema.extend({
  /** Where the user stopped reading. */
  since: z.date(),
});

/** Sent along with a catch-up. The text refers to a source by its position, starting at 1. */
export type CatchUpMetadata = {
  sources: { id: string; channelId: string; threadId: string | null }[];
  /** Older messages were left out. */
  isPartial: boolean;
};
