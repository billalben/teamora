import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@/server/prisma";
import { utapi } from "@/server/uploadthing";
import { as, createAttachment, createWorkspace, expectError, text } from "@/tests/support/fixtures";

let world: Awaited<ReturnType<typeof createWorkspace>>;

beforeEach(async () => {
  world = await createWorkspace();
  vi.mocked(utapi.deleteFiles).mockClear();
});

it("lets only the author change a message, even against admins", async () => {
  const messageId = world.message.id;

  await expectError(as(world.owner).message.update({ messageId, content: text("Changed") }), "FORBIDDEN");
  await expectError(as(world.owner).message.delete({ messageId }), "FORBIDDEN");
  await expectError(as(world.owner).message.restore({ messageId }), "FORBIDDEN");
});

it("refuses empty messages", async () => {
  await expectError(
    as(world.member).message.create({ channelId: world.channelId, content: text("  ") }),
    "BAD_REQUEST"
  );
});

it("keeps threads one level deep", async () => {
  const { channelId, member, message } = world;
  const reply = await as(member).message.create({ channelId, threadId: message.id, content: text("Reply") });

  await expectError(as(member).message.create({ channelId, threadId: reply.id, content: text("Nested") }), "NOT_FOUND");
});

it("never sends deleted content, and doesn't count undo as an edit", async () => {
  const { channelId, member, owner, message } = world;

  await as(member).message.delete({ messageId: message.id });
  const { items } = await as(owner).message.list({ channelId });
  expect(items[0]).toMatchObject({ id: message.id, content: null, canRestore: true });

  const restored = await as(member).message.restore({ messageId: message.id });
  expect(restored).toMatchObject({ content: text("Hello"), deletedAt: null, editedAt: null });
});

describe("attachments", () => {
  const content = { type: "doc" as const };

  it("can only be attached by their uploader, once", async () => {
    const { channelId, member, owner } = world;
    const { id: attachmentId, url } = await createAttachment(member);

    await expectError(as(owner).message.create({ channelId, content, attachmentId }), "BAD_REQUEST");
    await expect(as(member).message.create({ channelId, content, attachmentId })).resolves.toMatchObject({
      imageUrl: url,
    });
    await expectError(as(member).message.create({ channelId, content, attachmentId }), "BAD_REQUEST");
    expect(utapi.deleteFiles).not.toHaveBeenCalled();
  });

  it("can only be deleted by their uploader, before they are sent", async () => {
    const { channelId, member, owner } = world;
    const staged = await createAttachment(member);

    await expectError(as(owner).attachment.deleteUpload({ attachmentId: staged.id }), "NOT_FOUND");
    expect(utapi.deleteFiles).not.toHaveBeenCalled();

    await as(member).attachment.deleteUpload({ attachmentId: staged.id });
    expect(utapi.deleteFiles).toHaveBeenCalledExactlyOnceWith([staged.key]);

    const sent = await createAttachment(member);
    await as(member).message.create({ channelId, content, attachmentId: sent.id });
    await expectError(as(member).attachment.deleteUpload({ attachmentId: sent.id }), "NOT_FOUND");
  });

  it("are deleted when removed from a message, and with the message", async () => {
    const { channelId, member } = world;
    const [first, second] = [await createAttachment(member), await createAttachment(member)];
    const edited = await as(member).message.create({ channelId, content: text("A"), attachmentId: first.id });
    const deleted = await as(member).message.create({ channelId, content: text("B"), attachmentId: second.id });

    await expect(
      as(member).message.update({ messageId: edited.id, content: text("A"), removeImage: true })
    ).resolves.toMatchObject({ imageUrl: null });
    await as(member).message.delete({ messageId: deleted.id });

    expect(vi.mocked(utapi.deleteFiles).mock.calls).toEqual([[[first.key]], [[second.key]]]);
    expect(await prisma.attachment.count({ where: { uploaderId: member.id } })).toBe(0);
  });

  it("leave nothing to restore when there was no text", async () => {
    const { channelId, member } = world;
    const { id: attachmentId } = await createAttachment(member);
    const sent = await as(member).message.create({ channelId, content, attachmentId });

    await expect(as(member).message.delete({ messageId: sent.id })).resolves.toMatchObject({ canRestore: false });
    await expectError(as(member).message.restore({ messageId: sent.id }), "BAD_REQUEST");
  });

  it("are deleted with their channel", async () => {
    const { channelId, member, owner } = world;
    const attachment = await createAttachment(member);
    await as(member).message.create({ channelId, content, attachmentId: attachment.id });

    await as(owner).channel.delete({ channelId });

    expect(utapi.deleteFiles).toHaveBeenCalledExactlyOnceWith([attachment.key]);
  });
});
