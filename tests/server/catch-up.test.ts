import { beforeEach, expect, it } from "vitest";
import { prisma } from "@/server/prisma";
import { loadMissedMessages } from "@/server/services/catch-up";
import { toContentColumns } from "@/server/services/messages";
import { as, createWorkspace, expectError, text } from "@/tests/support/fixtures";

let world: Awaited<ReturnType<typeof createWorkspace>>;

beforeEach(async () => {
  world = await createWorkspace();
});

const post = (value: string, threadId?: string) =>
  as(world.member).message.create({ channelId: world.channelId, content: text(value), threadId });

const fill = (count: number, value: string) =>
  prisma.message.createMany({
    data: Array.from({ length: count }, (_, index) => ({
      channelId: world.channelId,
      authorId: world.member.id,
      ...toContentColumns(text(`${value} ${index}`)),
      createdAt: new Date(world.message.createdAt.getTime() + index + 1),
    })),
  });

it("covers what came after the read position, replies included, and never deleted messages", async () => {
  const { channelId, member, message } = world;
  const news = await post("News");
  const deleted = await post("Regrets");
  await as(member).message.delete({ messageId: deleted.id });
  const reply = await post("Answer", message.id);

  const { transcript, sources, isPartial } = await loadMissedMessages(channelId, message.createdAt);

  expect(sources).toEqual([
    { id: news.id, channelId, threadId: null },
    { id: reply.id, channelId, threadId: message.id },
  ]);
  expect(transcript).toMatch(/^\[1\] Mia - .*\nNews\n\n\[2\] Mia - .* \(reply in a thread\)\nAnswer$/);
  expect(isPartial).toBe(false);
});

it("keeps the newest messages when there are too many, or they are too long", async () => {
  const { channelId, message } = world;
  await fill(160, "Message");

  const many = await loadMissedMessages(channelId, message.createdAt);
  expect(many.sources).toHaveLength(150);
  expect(many.transcript).toContain("Message 159");
  expect(many.isPartial).toBe(true);

  await prisma.message.deleteMany({ where: { channelId, id: { not: message.id } } });
  await fill(10, "x".repeat(15_000));

  const long = await loadMissedMessages(channelId, message.createdAt);
  expect(long.sources).toHaveLength(2);
  expect(long.isPartial).toBe(true);
});

it("says so when there is nothing to catch up on", async () => {
  const { channelId, owner, message } = world;

  await expectError(as(owner).ai.channel.catchUp.generate({ channelId, since: message.createdAt }), "BAD_REQUEST");
});
