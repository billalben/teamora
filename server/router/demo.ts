import { headers } from "next/headers";
import { after } from "next/server";
import { z } from "zod";
import { auth } from "@/server/auth";
import { createSampleWorkspace } from "@/server/demo/sample-workspace";
import { LIMITS } from "@/server/limits";
import { base } from "@/server/middlewares/base";
import { demoSecurityMiddleware } from "@/server/middlewares/security";
import { prisma } from "@/server/prisma";
import { countActiveGuests, deleteExpiredGuests } from "@/server/services/guests";
import { getCurrentUser } from "@/server/session";

export const startDemo = base
  .use(demoSecurityMiddleware)
  .route({
    method: "POST",
    path: "/demo",
    summary: "Start Demo",
    description: "Signs the visitor in as a temporary guest with a private copy of the sample workspace.",
    tags: ["Demo"],
  })
  .output(z.object({ path: z.string() }))
  .handler(async ({ errors }) => {
    const requestHeaders = await headers();

    // Otherwise another site could replace a visitor's session with a guest one.
    if (requestHeaders.get("sec-fetch-site") === "cross-site") throw errors.FORBIDDEN();

    // Keeps the session of someone who is already signed in, guest or not.
    if (await getCurrentUser()) return { path: "/workspace" };

    after(async () => {
      try {
        await deleteExpiredGuests();
      } catch (error) {
        console.error("[demo] failed to delete expired guests", error);
      }
    });

    if ((await countActiveGuests()) >= LIMITS.activeGuests) {
      throw errors.BAD_REQUEST({ message: "The demo is very busy right now. Please try again later." });
    }

    const { user } = await auth.api.signInAnonymous({ headers: requestHeaders });

    try {
      const { workspaceId, startChannelId } = await createSampleWorkspace(user.id);

      return { path: `/workspace/${workspaceId}/channel/${startChannelId}` };
    } catch (error) {
      await prisma.user.deleteMany({ where: { id: user.id } });

      throw error;
    }
  });
