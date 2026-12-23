import { beforeEach, describe, expect, it, vi } from "vitest";
import { workspaceRoom } from "@/lib/realtime/rooms";
import { notifyRoom } from "@/server/services/realtime";
import { as, createWorkspace, expectError, mentioning, type TestUser, text } from "@/tests/support/fixtures";

let world: Awaited<ReturnType<typeof createWorkspace>>;

beforeEach(async () => {
  world = await createWorkspace();
  vi.mocked(notifyRoom).mockClear();
});

const unreadFor = async (user: TestUser) => (await as(user).channel.unread.list({ workspaceId: world.workspaceId }))[0];
const mentionsFor = (user: TestUser) => as(user).mention.list({ workspaceId: world.workspaceId });
const post = (user: TestUser, content = text("News"), threadId?: string) =>
  as(user).message.create({ channelId: world.channelId, content, threadId });
const markRead = (user: TestUser, messageId: string) =>
  as(user).channel.unread.markRead({ channelId: world.channelId, messageId });

/** Who was told to fetch their counts again. */
const refreshed = () =>
  vi
    .mocked(notifyRoom)
    .mock.calls.filter(
      ([room, { event }]) => room === workspaceRoom(world.workspaceId) && event?.type === "unread:changed"
    )
    .flatMap(([, { recipients }]) => recipients);

describe("unread counts", () => {
  it("count other people's messages, but not replies, deleted messages or your own", async () => {
    const { owner, member, message } = world;
    await post(member);
    await post(member, text("Reply"), message.id);
    const deleted = await post(member);
    await as(member).message.delete({ messageId: deleted.id });

    expect(await unreadFor(owner)).toMatchObject({ unreadCount: 2, mentionCount: 0 });
    expect(await unreadFor(member)).toMatchObject({ unreadCount: 0, lastUnreadAt: null });
  });

  it("start when someone joins the channel, without its history", async () => {
    const { channelId, owner, member, bystander } = world;
    await as(owner).channel.member.update({ channelId, userIds: [member.id, bystander.id] });
    expect(await unreadFor(bystander)).toMatchObject({ unreadCount: 0 });

    await post(member);
    expect(await unreadFor(bystander)).toMatchObject({ unreadCount: 1 });
  });

  it("clear up to the message that was read, and never come back", async () => {
    const { owner, member, message } = world;
    const second = await post(member);
    await post(member);

    await markRead(owner, second.id);
    expect(await unreadFor(owner)).toMatchObject({ unreadCount: 1, lastReadAt: second.createdAt });

    await markRead(owner, message.id);
    expect(await unreadFor(owner)).toMatchObject({ unreadCount: 1, lastReadAt: second.createdAt });
    expect(refreshed()).toEqual([owner.id, owner.id]);
  });

  it("are never given for channels the user can't open", async () => {
    const { workspaceId, bystander, outsider } = world;

    expect(await as(bystander).channel.unread.list({ workspaceId })).toEqual([]);
    await expectError(as(outsider).channel.unread.list({ workspaceId }), "NOT_FOUND");
    await expectError(as(outsider).mention.list({ workspaceId }), "NOT_FOUND");
    await expectError(as(outsider).mention.markRead({ workspaceId }), "NOT_FOUND");
  });
});

describe("mentions", () => {
  it("only reach people who can open the channel, and never the author", async () => {
    const { owner, member, bystander, outsider } = world;
    await post(member, mentioning(owner, bystander, outsider, member));

    expect(await mentionsFor(owner)).toMatchObject([{ channelName: "design", isRead: false }]);
    expect(await mentionsFor(bystander)).toEqual([]);
    expect(await mentionsFor(member)).toEqual([]);
    expect(refreshed()).toEqual([owner.id]);
  });

  it("follow edits, and keep their read state", async () => {
    const { owner, admin, member } = world;
    const { id: messageId } = await post(member, mentioning(owner));
    await markRead(owner, messageId);
    vi.mocked(notifyRoom).mockClear();

    await as(member).message.update({ messageId, content: mentioning(owner, admin) });
    expect(await mentionsFor(owner)).toMatchObject([{ isRead: true }]);
    expect(await mentionsFor(admin)).toMatchObject([{ isRead: false }]);
    expect(refreshed()).toEqual([admin.id]);

    await as(member).message.update({ messageId, content: text("Nobody") });
    expect(await mentionsFor(owner)).toEqual([]);
  });

  it("are read with the channel, except those in threads", async () => {
    const { owner, member, message } = world;
    const top = await post(member, mentioning(owner));
    const reply = await post(member, mentioning(owner), message.id);

    await markRead(owner, top.id);
    expect(await unreadFor(owner)).toMatchObject({ unreadCount: 0, mentionCount: 1 });
    expect(await mentionsFor(owner)).toMatchObject([
      { message: { id: reply.id }, isRead: false },
      { message: { id: top.id }, isRead: true },
    ]);

    await as(owner).mention.markRead({ workspaceId: world.workspaceId, threadId: message.id });
    expect(await unreadFor(owner)).toMatchObject({ mentionCount: 0 });
  });

  it("can be read one at a time or all at once, and only by the person mentioned", async () => {
    const { workspaceId, owner, admin, member } = world;
    const first = await post(member, mentioning(owner, admin));
    await post(member, mentioning(owner));

    await as(owner).mention.markRead({ workspaceId, messageId: first.id });
    expect(await unreadFor(owner)).toMatchObject({ mentionCount: 1 });
    expect(await unreadFor(admin)).toMatchObject({ mentionCount: 1 });

    await as(owner).mention.markRead({ workspaceId });
    expect(await unreadFor(owner)).toMatchObject({ mentionCount: 0 });
    expect(await unreadFor(admin)).toMatchObject({ mentionCount: 1 });
  });

  it("disappear with the message, and with access to the channel", async () => {
    const { channelId, owner, member, bystander } = world;
    await as(owner).channel.member.update({ channelId, userIds: [member.id, bystander.id] });
    const { id: messageId } = await post(owner, mentioning(member, bystander));

    await as(bystander).channel.leave({ channelId });
    expect(await mentionsFor(bystander)).toEqual([]);

    await as(owner).message.delete({ messageId });
    expect(await mentionsFor(member)).toEqual([]);
    expect(await unreadFor(member)).toMatchObject({ unreadCount: 0, mentionCount: 0 });

    await as(owner).message.restore({ messageId });
    expect(await mentionsFor(member)).toHaveLength(1);
  });
});
