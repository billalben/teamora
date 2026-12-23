import "server-only";

import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { organization } from "better-auth/plugins";
import { env } from "@/lib/env";
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH, profileSchema } from "@/schemas/auth";
import { LIMITS } from "@/server/limits";
import { prisma } from "@/server/prisma";

const ONE_WEEK_IN_SECONDS = 60 * 60 * 24 * 7;

/** Better Auth accepts any name and image URL, so the profile rules live here. */
function validateProfile<T extends { name?: string; image?: string | null }>(user: T) {
  if (user.image) {
    throw new APIError("BAD_REQUEST", { message: "Custom profile images aren't supported." });
  }

  if (user.name === undefined) return { data: user };

  const profile = profileSchema.safeParse({ name: user.name });

  if (!profile.success) {
    throw new APIError("BAD_REQUEST", { message: profile.error.issues[0].message });
  }

  return { data: { ...user, name: profile.data.name } };
}

export const auth = betterAuth({
  appName: "Teamora",
  baseURL: env.BETTER_AUTH_URL,
  secret: env.BETTER_AUTH_SECRET,
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: PASSWORD_MIN_LENGTH,
    maxPasswordLength: PASSWORD_MAX_LENGTH,
  },
  databaseHooks: {
    user: {
      create: { before: async (user) => validateProfile(user) },
      update: { before: async (user) => validateProfile(user) },
    },
  },
  plugins: [
    // Workspaces are Better Auth organizations. The browser reaches them only
    // through the oRPC procedures; see `app/api/auth/[...all]/route.ts`.
    organization({
      organizationLimit: LIMITS.workspacesPerUser,
      membershipLimit: LIMITS.membersPerWorkspace,
      invitationExpiresIn: ONE_WEEK_IN_SECONDS,
      cancelPendingInvitationsOnReInvite: true,
    }),
    // Must stay last so it sees cookies set by the plugins above.
    nextCookies(),
  ],
});
