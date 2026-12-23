import arcjet, { detectBot, shield, slidingWindow } from "@arcjet/next";
import { env } from "@/lib/env";

// Re-export the rules to simplify imports inside handlers
export { detectBot, shield, slidingWindow };

// Create a base Arcjet instance for use by each handler
export const aj = arcjet({
  // Get your site key from https://app.arcjet.com
  // and set it as an environment variable rather than hard coding.
  // See: https://nextjs.org/docs/app/building-your-application/configuring/environment-variables
  key: env.ARCJET_KEY,
  characteristics: ["userId"],
  // Rules are added per operation type in `server/middlewares/security.ts`.
  rules: [],
});

/** For visitors without an account, and limits a new guest account must not reset. */
export const ajByIp = arcjet({
  key: env.ARCJET_KEY,
  characteristics: ["ip.src"],
  rules: [],
});
