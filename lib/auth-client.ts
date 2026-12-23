import { createAuthClient } from "better-auth/react";

/** Sign-in, sign-up and account calls. Workspaces go through `orpc.workspace`. */
export const authClient = createAuthClient();
