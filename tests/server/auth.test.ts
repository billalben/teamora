import { randomUUID } from "node:crypto";
import { expect, it } from "vitest";
import { auth } from "@/server/auth";
import { prisma } from "@/server/prisma";

const COOKIE = "better-auth.session_token";

/** The session cookie a browser ends up with: the last one wins. */
async function signUp(cookie?: string) {
  const response = await auth.handler(
    new Request(`${process.env.BETTER_AUTH_URL}/api/auth/sign-up/email`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: process.env.BETTER_AUTH_URL!,
        ...(cookie && { cookie: `${COOKIE}=${cookie}` }),
      },
      body: JSON.stringify({ name: "Mia", email: `${randomUUID()}@example.test`, password: randomUUID() }),
    })
  );
  const { user } = (await response.json()) as { user: { id: string } };
  const last = response.headers.getSetCookie().findLast((value) => value.startsWith(`${COOKIE}=`));

  return { userId: user.id, cookie: last?.split(";")[0].slice(COOKIE.length + 1) };
}

it("signs people up even when their browser still holds an expired session", async () => {
  const old = await signUp();
  expect(old.cookie).toBeTruthy();
  await prisma.session.deleteMany({ where: { userId: old.userId } });

  const { userId, cookie } = await signUp(old.cookie);
  const session = await auth.api.getSession({ headers: new Headers({ cookie: `${COOKIE}=${cookie}` }) });

  expect(session?.user.id).toBe(userId);
});
