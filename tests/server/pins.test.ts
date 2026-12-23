import { beforeEach, expect, it, vi } from "vitest";
import { channelRoom } from "@/lib/realtime/rooms";
import { prisma } from "@/server/prisma";
import { notifyRoom } from "@/server/services/realtime";
import { as, createWorkspace, expectError, text } from "@/tests/support/fixtures";

let world: Awaited<ReturnType<typeof createWorkspace>>;

beforeEach(async () => {
  world = await createWorkspace();
  vi.mocked(notifyRoom).mockClear();
});

const listPins = async () => {
  const pins = await as(world.owner).message.pin.list({ channelId: world.channelId });

  return pins.map(({ id }) => id);
};

it("pins messages and replies for everyone, latest pin first", async () => {
  const { channelId, owner, member, message } = world;
  const reply = await as(member).message.create({ channelId, threadId: message.id, content: text("Reply") });

  await as(owner).message.pin.set({ messageId: reply.id, isPinned: true });
  const pinned = await as(member).message.pin.set({ messageId: message.id, isPinned: true });

  expect(await listPins()).toEqual([message.id, reply.id]);
  expect(notifyRoom).toHaveBeenLastCalledWith(channelRoom(channelId), {
    event: { type: "message:updated", payload: { message: pinned } },
  });

  await as(owner).message.pin.set({ messageId: message.id, isPinned: false });
  expect(await listPins()).toEqual([reply.id]);
});

it("unpins a deleted message for good, and refuses to pin it", async () => {
  const { owner, member, message } = world;
  await as(owner).message.pin.set({ messageId: message.id, isPinned: true });
  await as(member).message.delete({ messageId: message.id });

  expect(await listPins()).toEqual([]);
  await expectError(as(owner).message.pin.set({ messageId: message.id, isPinned: true }), "BAD_REQUEST");

  await as(member).message.restore({ messageId: message.id });
  expect(await listPins()).toEqual([]);
});

it("limits how many messages a channel can pin", async () => {
  const { channelId, owner, member, message } = world;
  await prisma.message.createMany({
    data: Array.from({ length: 50 }, () => ({
      channelId,
      authorId: member.id,
      content: { type: "doc" },
      pinnedAt: new Date(),
    })),
  });

  await expectError(as(owner).message.pin.set({ messageId: message.id, isPinned: true }), "BAD_REQUEST");
});
