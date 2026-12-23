import type { CurrentUser } from "@/schemas/user";
import { getCurrentUser } from "@/server/session";
import { base } from "./base";

export const requiredAuthMiddleware = base
  .$context<{ user?: CurrentUser }>()
  .middleware(async ({ context, next, errors }) => {
    const user = context.user ?? (await getCurrentUser());

    if (!user) {
      throw errors.UNAUTHORIZED();
    }

    return next({ context: { user } });
  });
