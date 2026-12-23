import { z } from "zod";

/** What other people may see about a user. */
export const publicUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  image: z.string().nullable(),
});

export const currentUserSchema = publicUserSchema.extend({ email: z.string() });

export type PublicUser = z.infer<typeof publicUserSchema>;
export type CurrentUser = z.infer<typeof currentUserSchema>;
