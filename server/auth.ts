import "server-only";

import { randomUUID } from "node:crypto";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { anonymous, organization } from "better-auth/plugins";
import { env } from "@/lib/env";
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH, profileSchema } from "@/schemas/auth";
import { DEMO_EMAIL_DOMAIN } from "@/server/demo/content";
import { LIMITS } from "@/server/limits";
import { prisma } from "@/server/prisma";
import { deleteGuestWorkspaces } from "@/server/services/guests";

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

/** The demo's addresses are reserved, so nobody can register as a sample teammate. */
function validateEmail(user: { email: string; isAnonymous?: unknown }) {
  if (!user.isAnonymous && user.email.toLowerCase().endsWith(`@${DEMO_EMAIL_DOMAIN}`)) {
    throw new APIError("BAD_REQUEST", { message: "This email address can't be used." });
  }
}

/**
 * Ignores the cookie of a session that is gone, such as an expired demo. The
 * guest plugin looks it up after someone signs in or up, and would delete the
 * cookie of their new session along with it.
 */
const ignoreEndedSession = createAuthMiddleware(async (ctx) => {
  if (!ctx.headers || !/^\/sign-(in|up)\//.test(ctx.path)) return;

  const token = await ctx.getSignedCookie(ctx.context.authCookies.sessionToken.name, ctx.context.secret);
  const current = token ? await ctx.context.internalAdapter.findSession(token) : null;

  if (current && current.session.expiresAt > new Date()) return;

  // Hooks can replace headers, but not remove them.
  return { context: { headers: new Headers({ cookie: "" }) } };
});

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
      create: {
        before: async (user) => {
          validateEmail(user);

          return validateProfile(user);
        },
      },
      update: { before: async (user) => validateProfile(user) },
    },
  },
  hooks: { before: ignoreEndedSession },
  // Demos start through `demo.start`, which adds limits and the sample workspace.
  disabledPaths: ["/sign-in/anonymous", "/delete-anonymous-user"],
  plugins: [
    anonymous({
      generateName: () => "Guest",
      generateRandomEmail: () => `guest-${randomUUID()}@${DEMO_EMAIL_DOMAIN}`,
      // Runs when a guest signs in or signs up. The plugin then deletes the guest account.
      onLinkAccount: ({ anonymousUser }) => deleteGuestWorkspaces([anonymousUser.user.id]),
    }),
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
