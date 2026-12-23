import { isWorkspaceAdmin, workspaceRoleSchema } from "@/schemas/member";
import { prisma } from "@/server/prisma";

/**
 * The single rule for who may use a channel: workspace owners and admins see
 * every channel, everyone else only the channels they were added to. Returns
 * null when the channel is missing or off limits, so callers answer both the
 * same way and never reveal that a private channel exists.
 */
export async function getChannelAccess(userId: string, channelId: string) {
  const channel = await prisma.channel.findUnique({
    where: { id: channelId },
    select: {
      id: true,
      name: true,
      createdById: true,
      workspaceId: true,
      workspace: { select: { members: { where: { userId }, select: { id: true, role: true } } } },
      members: { where: { member: { userId } }, select: { memberId: true } },
    },
  });

  const membership = channel?.workspace.members[0];

  if (!channel || !membership) return null;

  const isAdmin = isWorkspaceAdmin(workspaceRoleSchema.parse(membership.role));
  const isMember = channel.members.length > 0;

  if (!isAdmin && !isMember) return null;

  return {
    channel: {
      id: channel.id,
      name: channel.name,
      createdById: channel.createdById,
      workspaceId: channel.workspaceId,
    },
    memberId: membership.id,
    isAdmin,
    isMember,
  };
}

/** Loads a message only when the user may use the channel it belongs to. */
export async function getAccessibleMessage(userId: string, messageId: string) {
  const message = await prisma.message.findUnique({
    where: { id: messageId },
    select: {
      id: true,
      channelId: true,
      threadId: true,
      authorId: true,
      content: true,
      deletedAt: true,
      attachment: { select: { key: true } },
    },
  });

  if (!message || !(await getChannelAccess(userId, message.channelId))) return null;

  return message;
}
