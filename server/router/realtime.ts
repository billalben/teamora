import { z } from "zod";
import { env } from "@/lib/env";
import { channelRoom, workspaceRoom } from "@/lib/realtime/rooms";
import { createRoomToken } from "@/lib/realtime/token";
import { type JoinRoom, joinRoomSchema } from "@/schemas/realtime";
import { requiredAuthMiddleware } from "@/server/middlewares/auth";
import { base } from "@/server/middlewares/base";
import { readSecurityMiddleware, standardSecurityMiddleware } from "@/server/middlewares/security";
import { prisma } from "@/server/prisma";
import { getChannelAccess } from "@/server/services/channel-access";

/** The room's name, or null when the user may not join it. */
async function findRoom(userId: string, target: JoinRoom) {
  if (target.type === "channel") {
    return (await getChannelAccess(userId, target.channelId)) ? channelRoom(target.channelId) : null;
  }

  const membership = await prisma.member.findUnique({
    where: { organizationId_userId: { organizationId: target.workspaceId, userId } },
    select: { id: true },
  });

  return membership ? workspaceRoom(target.workspaceId) : null;
}

export const createRealtimeToken = base
  .use(requiredAuthMiddleware)
  .use(standardSecurityMiddleware)
  .use(readSecurityMiddleware)
  .route({
    method: "POST",
    path: "/realtime/token",
    summary: "Create Realtime Token",
    description: "A short-lived token that opens one realtime room the user has access to.",
    tags: ["Realtime"],
  })
  .input(joinRoomSchema)
  .output(z.object({ token: z.string() }))
  .handler(async ({ context, input, errors }) => {
    const room = await findRoom(context.user.id, input);

    if (!room) {
      throw errors.NOT_FOUND();
    }

    return { token: await createRoomToken(env.REALTIME_SECRET, { room, userId: context.user.id }) };
  });
