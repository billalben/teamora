import { z } from "zod";

/** What other people may see about a user. */
export const publicUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  image: z.string().nullable(),
});

export type PublicUser = z.infer<typeof publicUserSchema>;

export type CurrentUser = PublicUser & {
  email: string;
  /** Signed in through the demo. The account is temporary. */
  isGuest: boolean;
};
