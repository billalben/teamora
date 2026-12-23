import { ORPCError } from "@orpc/server";
import { APIError } from "better-auth/api";

/**
 * Runs a Better Auth call and rethrows its errors as typed API errors. The user
 * is already authenticated here, so its 401s mean "not allowed" and must not
 * send the client to the sign-in page.
 */
export async function withAuthErrors<T>(call: () => Promise<T>): Promise<T> {
  try {
    return await call();
  } catch (error) {
    if (error instanceof APIError && error.statusCode < 500) {
      const code = error.statusCode === 401 || error.statusCode === 403 ? "FORBIDDEN" : "BAD_REQUEST";

      throw new ORPCError(code, { message: error.body?.message ?? "This action isn't allowed." });
    }

    throw error;
  }
}
