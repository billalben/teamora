import { z } from "zod";
import { Prisma } from "@/lib/generated/prisma/client";
import {
  channelIdSchema,
  channelSummarySchema,
  createChannelSchema,
  updateChannelMembersSchema,
  updateChannelSchema,
} from "@/schemas/channel";
import { type CurrentUser, publicUserSchema } from "@/schemas/user";
import { workspaceIdSchema } from "@/schemas/workspace";
import { LIMITS } from "@/server/limits";
import { requiredAuthMiddleware } from "@/server/middlewares/auth";
import { base } from "@/server/middlewares/base";
import {
  heavyWriteSecurityMiddleware,
  readSecurityMiddleware,
  standardSecurityMiddleware,
} from "@/server/middlewares/security";
import { requiredWorkspaceAdminMiddleware, requiredWorkspaceMiddleware } from "@/server/middlewares/workspace";
import { prisma } from "@/server/prisma";
import { channelRoom, workspaceRoom } from "@/lib/realtime/rooms";
import { deleteFiles } from "@/server/services/attachments";
import { accessibleChannels, getChannelAccess, listChannelAudience } from "@/server/services/channel-access";
import { notifyRoom } from "@/server/services/realtime";

const channelSummarySelect = { id: true, name: true, createdById: true } as const;

function isNameTaken(error: unknown) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

function notifyChannelsChanged(workspaceId: string, channelId: string) {
  return notifyRoom(workspaceRoom(workspaceId), { event: { type: "channels:changed", payload: { channelId } } });
}

const channelBase = base.$context<{ user: CurrentUser }>();

const requiredChannelMiddleware = channelBase.middleware(
  async ({ context, next, errors }, input: { channelId: string }) => {
    const access = await getChannelAccess(context.user.id, input.channelId);

    if (!access) {
      throw errors.NOT_FOUND({ message: "This channel doesn't exist or you don't have access to it." });
    }

    return next({ context: access });
  }
);

const requiredChannelAdminMiddleware = channelBase.middleware(
  async ({ context, next, errors }, input: { channelId: string }) => {
    const access = await getChannelAccess(context.user.id, input.channelId);

    if (!access) {
      throw errors.NOT_FOUND({ message: "This channel doesn't exist or you don't have access to it." });
    }

    if (!access.isAdmin) {
      throw errors.FORBIDDEN({ message: "Only workspace admins can perform this action." });
    }

    return next({ context: access });
  }
);

export const createChannel = base
  .use(requiredAuthMiddleware)
  .use(standardSecurityMiddleware)
  .use(heavyWriteSecurityMiddleware)
  .route({ method: "POST", path: "/channels", summary: "Create Channel", tags: ["Channel"] })
  .input(createChannelSchema)
  .use(requiredWorkspaceAdminMiddleware)
  .output(channelSummarySchema)
  .handler(async ({ context, input, errors }) => {
    const channelCount = await prisma.channel.count({ where: { workspaceId: context.workspace.id } });

    if (channelCount >= LIMITS.channelsPerWorkspace) {
      throw errors.BAD_REQUEST({ message: `A workspace can have up to ${LIMITS.channelsPerWorkspace} channels.` });
    }

    try {
      const channel = await prisma.channel.create({
        data: {
          name: input.name,
          workspaceId: context.workspace.id,
          createdById: context.user.id,
          members: { create: { memberId: context.membership.id } },
        },
        select: channelSummarySelect,
      });

      await notifyChannelsChanged(context.workspace.id, channel.id);

      return channel;
    } catch (error) {
      if (isNameTaken(error)) {
        throw errors.BAD_REQUEST({ message: "A channel with this name already exists." });
      }

      throw error;
    }
  });

export const listChannels = base
  .use(requiredAuthMiddleware)
  .use(standardSecurityMiddleware)
  .use(readSecurityMiddleware)
  .route({
    method: "GET",
    path: "/channels",
    summary: "List Channels",
    description: "List the workspace channels the user can access. Admins see every channel.",
    tags: ["Channel"],
  })
  .input(workspaceIdSchema)
  .use(requiredWorkspaceMiddleware)
  .output(z.array(channelSummarySchema))
  .handler(({ context }) =>
    prisma.channel.findMany({
      where: accessibleChannels(context.workspace.id, context.membership),
      select: channelSummarySelect,
      orderBy: { name: "asc" },
    })
  );

export const getChannel = base
  .use(requiredAuthMiddleware)
  .use(standardSecurityMiddleware)
  .use(readSecurityMiddleware)
  .route({ method: "GET", path: "/channels/:channelId", summary: "Get Channel", tags: ["Channel"] })
  .input(channelIdSchema)
  .use(requiredChannelMiddleware)
  .output(channelSummarySchema.extend({ isAdmin: z.boolean(), isMember: z.boolean() }))
  .handler(({ context }) => ({
    id: context.channel.id,
    name: context.channel.name,
    createdById: context.channel.createdById,
    isAdmin: context.isAdmin,
    isMember: context.isMember,
  }));

export const updateChannel = base
  .use(requiredAuthMiddleware)
  .use(standardSecurityMiddleware)
  .use(heavyWriteSecurityMiddleware)
  .route({ method: "PUT", path: "/channels/:channelId", summary: "Rename Channel", tags: ["Channel"] })
  .input(updateChannelSchema)
  .use(requiredChannelAdminMiddleware)
  .output(channelSummarySchema)
  .handler(async ({ context, input, errors }) => {
    try {
      const channel = await prisma.channel.update({
        where: { id: context.channel.id },
        data: { name: input.name },
        select: channelSummarySelect,
      });

      await notifyChannelsChanged(context.channel.workspaceId, channel.id);

      return channel;
    } catch (error) {
      if (isNameTaken(error)) {
        throw errors.BAD_REQUEST({ message: "A channel with this name already exists." });
      }

      throw error;
    }
  });

export const deleteChannel = base
  .use(requiredAuthMiddleware)
  .use(standardSecurityMiddleware)
  .use(heavyWriteSecurityMiddleware)
  .route({ method: "DELETE", path: "/channels/:channelId", summary: "Delete Channel", tags: ["Channel"] })
  .input(channelIdSchema)
  .use(requiredChannelAdminMiddleware)
  .output(z.void())
  .handler(async ({ context }) => {
    const { id: channelId, workspaceId } = context.channel;
    const attachments = await prisma.attachment.findMany({
      where: { message: { channelId } },
      select: { key: true },
    });

    // Messages, attachments and channel members cascade.
    await prisma.channel.delete({ where: { id: channelId } });

    await Promise.all([
      notifyRoom(channelRoom(channelId), { disconnect: "everyone" }),
      notifyChannelsChanged(workspaceId, channelId),
      deleteFiles(attachments),
    ]);
  });

export const listChannelMembers = base
  .use(requiredAuthMiddleware)
  .use(standardSecurityMiddleware)
  .use(readSecurityMiddleware)
  .route({
    method: "GET",
    path: "/channels/:channelId/members",
    summary: "List Channel Members",
    tags: ["Channel"],
  })
  .input(channelIdSchema)
  .use(requiredChannelMiddleware)
  .output(z.object({ createdById: z.string().nullable(), userIds: z.array(z.string()) }))
  .handler(async ({ context }) => {
    const members = await prisma.channelMember.findMany({
      where: { channelId: context.channel.id },
      select: { member: { select: { userId: true } } },
    });

    return {
      createdById: context.channel.createdById,
      userIds: members.map(({ member }) => member.userId),
    };
  });

export const getChannelAudience = base
  .use(requiredAuthMiddleware)
  .use(standardSecurityMiddleware)
  .use(readSecurityMiddleware)
  .route({
    method: "GET",
    path: "/channels/:channelId/audience",
    summary: "Get Channel Audience",
    description: "Everyone who can read the channel: the people added to it, and the workspace admins.",
    tags: ["Channel"],
  })
  .input(channelIdSchema)
  .use(requiredChannelMiddleware)
  .output(z.array(publicUserSchema))
  .handler(({ context }) => listChannelAudience(context.channel));

export const updateChannelMembers = base
  .use(requiredAuthMiddleware)
  .use(standardSecurityMiddleware)
  .use(heavyWriteSecurityMiddleware)
  .route({
    method: "PUT",
    path: "/channels/:channelId/members",
    summary: "Update Channel Members",
    description: "Replace the set of people who can access a channel. The creator always stays.",
    tags: ["Channel"],
  })
  .input(updateChannelMembersSchema)
  .use(requiredChannelAdminMiddleware)
  .output(z.void())
  .handler(async ({ context, input }) => {
    const { id: channelId, createdById, workspaceId } = context.channel;
    const userIds = createdById ? [...input.userIds, createdById] : input.userIds;

    // Looking members up by workspace drops anyone who doesn't belong to it.
    const members = await prisma.member.findMany({
      where: { organizationId: workspaceId, userId: { in: userIds } },
      select: { id: true },
    });
    const memberIds = members.map(({ id }) => id);

    // Admins keep access to every channel, so they stay connected.
    const removed = await prisma.channelMember.findMany({
      where: { channelId, memberId: { notIn: memberIds }, member: { role: "member" } },
      select: { member: { select: { userId: true } } },
    });

    await prisma.$transaction([
      prisma.channelMember.deleteMany({ where: { channelId, memberId: { notIn: memberIds } } }),
      prisma.channelMember.createMany({
        data: memberIds.map((memberId) => ({ channelId, memberId })),
        skipDuplicates: true,
      }),
    ]);

    await Promise.all([
      notifyRoom(channelRoom(channelId), { disconnect: removed.map(({ member }) => member.userId) }),
      notifyChannelsChanged(workspaceId, channelId),
    ]);
  });

export const leaveChannel = base
  .use(requiredAuthMiddleware)
  .use(standardSecurityMiddleware)
  .use(heavyWriteSecurityMiddleware)
  .route({ method: "POST", path: "/channels/:channelId/leave", summary: "Leave Channel", tags: ["Channel"] })
  .input(channelIdSchema)
  .use(requiredChannelMiddleware)
  .output(z.void())
  .handler(async ({ context, errors }) => {
    if (context.isAdmin) {
      throw errors.BAD_REQUEST({ message: "Admins always have access to every channel and cannot leave one." });
    }

    if (context.channel.createdById === context.user.id) {
      throw errors.BAD_REQUEST({ message: "The channel creator cannot leave the channel." });
    }

    await prisma.channelMember.deleteMany({
      where: { channelId: context.channel.id, memberId: context.memberId },
    });

    await notifyRoom(channelRoom(context.channel.id), { disconnect: [context.user.id] });
  });
