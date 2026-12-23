import type { ChannelUnread } from "@/schemas/unread";
import { prisma } from "@/server/prisma";

/**
 * Counts what a user has left to read in these channels, which the caller has
 * checked they can access. Without a read position, it starts when they joined
 * the channel, or the workspace for admins who were never added to it.
 */
export function listUnread(userId: string, channelIds: string[]) {
  return prisma.$queryRaw<ChannelUnread[]>`
    SELECT
      channel."id" AS "channelId",
      position."lastReadAt",
      unread."unreadCount",
      unread."lastUnreadAt",
      mentions."mentionCount"
    FROM "Channel" channel
    JOIN "Member" member ON member."organizationId" = channel."workspaceId" AND member."userId" = ${userId}
    LEFT JOIN "ChannelMember" added ON added."channelId" = channel."id" AND added."memberId" = member."id"
    LEFT JOIN "ChannelRead" reading ON reading."channelId" = channel."id" AND reading."userId" = ${userId}
    CROSS JOIN LATERAL (
      SELECT COALESCE(reading."lastReadAt", added."createdAt", member."createdAt") AS "lastReadAt"
    ) position
    CROSS JOIN LATERAL (
      SELECT COUNT(*)::int AS "unreadCount", MAX(message."createdAt") AS "lastUnreadAt"
      FROM "Message" message
      WHERE message."channelId" = channel."id"
        AND message."threadId" IS NULL
        AND message."createdAt" > position."lastReadAt"
        AND message."authorId" <> ${userId}
        AND message."deletedAt" IS NULL
    ) unread
    CROSS JOIN LATERAL (
      SELECT COUNT(*)::int AS "mentionCount"
      FROM "MessageMention" mention
      JOIN "Message" message ON message."id" = mention."messageId"
      WHERE mention."userId" = ${userId}
        AND mention."readAt" IS NULL
        AND message."channelId" = channel."id"
        AND message."deletedAt" IS NULL
    ) mentions
    WHERE channel."id" = ANY(${channelIds})
  `;
}
