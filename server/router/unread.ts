import { z } from "zod";
import { channelIdSchema } from "@/schemas/channel";
import { channelUnreadSchema, mentionSchema } from "@/schemas/unread";
import { workspaceIdSchema } from "@/schemas/workspace";
import { requiredAuthMiddleware } from "@/server/middlewares/auth";
import { base } from "@/server/middlewares/base";
import { readSecurityMiddleware, standardSecurityMiddleware } from "@/server/middlewares/security";
import { requiredWorkspaceMiddleware } from "@/server/middlewares/workspace";
import { prisma } from "@/server/prisma";
import { accessibleChannels, getChannelAccess } from "@/server/services/channel-access";
import { messageSelect, toMessage } from "@/server/services/messages";
import { notifyUnreadChanged } from "@/server/services/realtime";
import { listUnread } from "@/server/services/unread";

const MENTIONS_SHOWN = 50;

// Marking as read happens on its own while someone reads, so it counts as reading:
// a busy channel must not use up the limit for sending messages.
const readBase = base.use(requiredAuthMiddleware).use(standardSecurityMiddleware).use(readSecurityMiddleware);

export const listChannelUnread = readBase
  .route({
    method: "GET",
    path: "/workspaces/:workspaceId/unread",
    summary: "List Unread",
    description: "What the user has left to read in each channel they can access.",
    tags: ["Unread"],
  })
  .input(workspaceIdSchema)
  .use(requiredWorkspaceMiddleware)
  .output(z.array(channelUnreadSchema))
  .handler(async ({ context }) => {
    const channels = await prisma.channel.findMany({
      where: accessibleChannels(context.workspace.id, context.membership),
      select: { id: true },
    });

    return listUnread(
      context.user.id,
      channels.map(({ id }) => id)
    );
  });

export const markChannelRead = readBase
  .route({
    method: "POST",
    path: "/channels/:channelId/read",
    summary: "Mark Channel Read",
    description: "Moves the user's read position to a message. It never moves back.",
    tags: ["Unread"],
  })
  .input(channelIdSchema.extend({ messageId: z.string() }))
  .output(z.void())
  .handler(async ({ context, input, errors }) => {
    const access = await getChannelAccess(context.user.id, input.channelId);
    const message =
      access &&
      (await prisma.message.findFirst({
        where: { id: input.messageId, channelId: access.channel.id, threadId: null },
        select: { createdAt: true },
      }));

    if (!message) throw errors.NOT_FOUND();

    const position = { channelId: access.channel.id, userId: context.user.id };
    const lastReadAt = message.createdAt;

    await prisma.$transaction([
      prisma.channelRead.createMany({ data: [{ ...position, lastReadAt }], skipDuplicates: true }),
      prisma.channelRead.updateMany({ where: { ...position, lastReadAt: { lt: lastReadAt } }, data: { lastReadAt } }),
      prisma.messageMention.updateMany({
        where: {
          userId: context.user.id,
          readAt: null,
          message: { channelId: access.channel.id, threadId: null, createdAt: { lte: lastReadAt } },
        },
        data: { readAt: new Date() },
      }),
    ]);

    await notifyUnreadChanged(access.channel.workspaceId, [context.user.id]);
  });

export const listMentions = readBase
  .route({
    method: "GET",
    path: "/workspaces/:workspaceId/mentions",
    summary: "List Mentions",
    description: "The latest messages that mention the user, in channels they can still access.",
    tags: ["Unread"],
  })
  .input(workspaceIdSchema)
  .use(requiredWorkspaceMiddleware)
  .output(z.array(mentionSchema))
  .handler(async ({ context }) => {
    const mentions = await prisma.messageMention.findMany({
      where: {
        userId: context.user.id,
        message: { deletedAt: null, channel: accessibleChannels(context.workspace.id, context.membership) },
      },
      select: { readAt: true, message: { select: { ...messageSelect, channel: { select: { name: true } } } } },
      orderBy: [{ message: { createdAt: "desc" } }, { messageId: "desc" }],
      take: MENTIONS_SHOWN,
    });

    return mentions.map(({ readAt, message: { channel, ...message } }) => ({
      message: toMessage(message),
      channelName: channel.name,
      isRead: readAt !== null,
    }));
  });

export const markMentionsRead = readBase
  .route({
    method: "POST",
    path: "/workspaces/:workspaceId/mentions/read",
    summary: "Mark Mentions Read",
    description: "Marks one mention as read, those in a thread, or all of them.",
    tags: ["Unread"],
  })
  .input(workspaceIdSchema.extend({ messageId: z.string().optional(), threadId: z.string().optional() }))
  .use(requiredWorkspaceMiddleware)
  .output(z.void())
  .handler(async ({ context, input }) => {
    const { count } = await prisma.messageMention.updateMany({
      where: {
        userId: context.user.id,
        readAt: null,
        message: { id: input.messageId, threadId: input.threadId, channel: { workspaceId: context.workspace.id } },
      },
      data: { readAt: new Date() },
    });

    if (count > 0) await notifyUnreadChanged(context.workspace.id, [context.user.id]);
  });
