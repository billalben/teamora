import { randomUUID } from "node:crypto";
import type { Prisma } from "@/lib/generated/prisma/client";
import { prisma } from "@/server/prisma";
import {
  DEMO_EMAIL_DOMAIN,
  SAMPLE_CHANNELS,
  SAMPLE_START_CHANNEL,
  SAMPLE_WORKSPACE_NAME,
  type SampleMessage,
  type Teammate,
  TEAMMATES,
} from "./content";

const teammates = Object.keys(TEAMMATES) as Teammate[];
const teammateId = (teammate: Teammate) => `demo-${teammate}`;

/** Creates a private copy of the sample workspace, owned by this user. */
export async function createSampleWorkspace(ownerId: string) {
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

  const addMessage = (message: SampleMessage, channelId: string, threadId?: string) => {
    const id = randomUUID();
    const createdAt = new Date(now - message.minutesAgo * 60_000);

    messages.push({
      id,
      channelId,
      threadId,
      authorId: teammateId(message.from),
      content: message.content as Prisma.InputJsonObject,
      createdAt,
    });

    for (const [emoji, people] of Object.entries(message.reactions ?? {})) {
      reactions.push(...people.map((person) => ({ messageId: id, userId: teammateId(person), emoji, createdAt })));
    }

    for (const reply of message.replies ?? []) addMessage(reply, channelId, id);
  };

  for (const { name, members, messages: channelMessages } of SAMPLE_CHANNELS) {
    const channelId = randomUUID();

    channels.push({ id: channelId, name, workspaceId, createdById: teammateId("maya") });
    channelMembers.push(
      { channelId, memberId: ownerMemberId },
      ...members.map((teammate) => ({ channelId, memberId: memberIds[teammate] }))
    );

    for (const message of channelMessages) addMessage(message, channelId);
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
  ]);

  const startChannel = channels.find(({ name }) => name === SAMPLE_START_CHANNEL)!;

  return { workspaceId, startChannelId: startChannel.id! };
}
