import "server-only";

import { headers } from "next/headers";
import { cache } from "react";
import type { CurrentUser } from "@/schemas/user";
import { auth } from "@/server/auth";

/** The signed-in user, validated against the database, or null. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) return null;

  const { id, name, email, image, isAnonymous } = session.user;

  return { id, name, email, image: image ?? null, isGuest: isAnonymous ?? false };
});
