import { randomUUID } from "node:crypto";
import type { Prisma } from "@/lib/generated/prisma/client";
import { collectMentions } from "@/lib/rich-text/mentions";
import type { RichText } from "@/schemas/message";
import { toContentColumns } from "@/server/services/messages";
import { prisma } from "@/server/prisma";
import {
  DEMO_EMAIL_DOMAIN,
  SAMPLE_CHANNELS,
  SAMPLE_START_CHANNEL,
  SAMPLE_WORKSPACE_NAME,
  type SampleMessage,
  type Teammate,
  TEAMMATES,
  VISITOR,
} from "./content";

const teammates = Object.keys(TEAMMATES) as Teammate[];
const teammateId = (teammate: Teammate) => `demo-${teammate}`;

/** Points the sample mentions at the person the workspace is for. */
function mentionOwner(content: RichText, owner: { id: string; name: string }): RichText {
  return JSON.parse(JSON.stringify(content), (_key, value) =>
    value?.type === "mention" && value.attrs.id === VISITOR.id
      ? { ...value, attrs: { id: owner.id, label: owner.name } }
      : value
  );
}

/** Creates a private copy of the sample workspace, owned by this user. */
export async function createSampleWorkspace(ownerId: string) {
  const owner = await prisma.user.findUniqueOrThrow({ where: { id: ownerId }, select: { id: true, name: true } });
  const workspaceId = randomUUID();
  const now = Date.now();

  const memberIds = Object.fromEntries(teammates.map((teammate) => [teammate, randomUUID()])) as Record<
    Teammate,
    string
  >;
  const ownerMemberId = randomUUID();

  const channels: Prisma.ChannelCreateManyInput[] = [];
  const channelMembers: Prisma.ChannelMemberCreateManyInput[] = [];
  const messages: Prisma.MessageCreateManyInput[] = [];
  const reactions: Prisma.MessageReactionCreateManyInput[] = [];
  const mentions: Prisma.MessageMentionCreateManyInput[] = [];
  const channelReads: Prisma.ChannelReadCreateManyInput[] = [];

  const sentAt = (message: { minutesAgo: number }) => new Date(now - message.minutesAgo * 60_000);

  const addMessage = (message: SampleMessage, channelId: string, lastReadAt: Date, threadId?: string) => {
    const id = randomUUID();
    const createdAt = sentAt(message);
    const content = mentionOwner(message.content, owner);

    messages.push({
      id,
      channelId,
      threadId,
      authorId: teammateId(message.from),
      ...toContentColumns(content),
      createdAt,
      pinnedAt: message.isPinned ? createdAt : null,
    });

    if (collectMentions(content).length > 0) {
      mentions.push({ messageId: id, userId: ownerId, readAt: createdAt <= lastReadAt ? lastReadAt : null });
    }

    for (const [emoji, people] of Object.entries(message.reactions ?? {})) {
      reactions.push(...people.map((person) => ({ messageId: id, userId: teammateId(person), emoji, createdAt })));
    }

    for (const reply of message.replies ?? []) addMessage(reply, channelId, lastReadAt, id);
  };

  for (const { name, members, unread, messages: channelMessages } of SAMPLE_CHANNELS) {
    const channelId = randomUUID();

    channels.push({ id: channelId, name, workspaceId, createdById: teammateId("maya") });
    channelMembers.push(
      { channelId, memberId: ownerMemberId },
      ...members.map((teammate) => ({ channelId, memberId: memberIds[teammate] }))
    );

    const lastReadAt = sentAt(channelMessages[channelMessages.length - 1 - unread]);
    channelReads.push({ channelId, userId: ownerId, lastReadAt });

    for (const message of channelMessages) addMessage(message, channelId, lastReadAt);
  }

  await prisma.$transaction([
    prisma.user.createMany({
      data: teammates.map((teammate) => ({
        id: teammateId(teammate),
        name: TEAMMATES[teammate].name,
        email: `${teammate}@${DEMO_EMAIL_DOMAIN}`,
      })),
      skipDuplicates: true,
    }),
    prisma.organization.create({ data: { id: workspaceId, name: SAMPLE_WORKSPACE_NAME, slug: workspaceId } }),
    prisma.member.createMany({
      data: [
        { id: ownerMemberId, organizationId: workspaceId, userId: ownerId, role: "owner" },
        ...teammates.map((teammate) => ({
          id: memberIds[teammate],
          organizationId: workspaceId,
          userId: teammateId(teammate),
          role: TEAMMATES[teammate].role,
        })),
      ],
    }),
    prisma.channel.createMany({ data: channels }),
    prisma.channelMember.createMany({ data: channelMembers }),
    prisma.message.createMany({ data: messages }),
    prisma.messageReaction.createMany({ data: reactions }),
    prisma.messageMention.createMany({ data: mentions }),
    prisma.channelRead.createMany({ data: channelReads }),
  ]);

  const startChannel = channels.find(({ name }) => name === SAMPLE_START_CHANNEL)!;

  return { workspaceId, startChannelId: startChannel.id! };
}
