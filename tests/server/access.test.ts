import { beforeEach, describe, expect, it } from "vitest";
import { as, createWorkspace, expectError, text } from "@/tests/support/fixtures";

let world: Awaited<ReturnType<typeof createWorkspace>>;

beforeEach(async () => {
  world = await createWorkspace();
});

/** Everything that reads or changes a channel, called as a given user. */
const channelCalls = {
  "read the channel": (user) => as(user).channel.get({ channelId: world.channelId }),
  "list its members": (user) => as(user).channel.member.list({ channelId: world.channelId }),
  "read messages": (user) => as(user).message.list({ channelId: world.channelId }),
  "read a thread": (user) => as(user).message.thread.list({ messageId: world.message.id }),
  "post a message": (user) => as(user).message.create({ channelId: world.channelId, content: text("Hi") }),
  "react to a message": (user) => as(user).message.reaction.toggle({ messageId: world.message.id, emoji: "👍" }),
  "pin a message": (user) => as(user).message.pin.set({ messageId: world.message.id, isPinned: true }),
  "see pinned messages": (user) => as(user).message.pin.list({ channelId: world.channelId }),
  "see who can read it": (user) => as(user).channel.audience({ channelId: world.channelId }),
  "mark it as read": (user) =>
    as(user)
      .channel.unread.markRead({ channelId: world.channelId, messageId: world.message.id })
      .then(() => true),
  "listen live": (user) => as(user).realtime.token({ type: "channel", channelId: world.channelId }),
} satisfies Record<string, (user: typeof world.owner | null) => Promise<unknown>>;

describe.each(Object.entries(channelCalls))("%s", (_name, call) => {
  it("is allowed for the owner, admins and channel members", async () => {
    await expect(call(world.owner)).resolves.toBeDefined();
    await expect(call(world.admin)).resolves.toBeDefined();
    await expect(call(world.member)).resolves.toBeDefined();
  });

  it("is refused for everyone else, without revealing the channel exists", async () => {
    await expectError(call(world.bystander), "NOT_FOUND");
    await expectError(call(world.outsider), "NOT_FOUND");
    await expectError(call(null), "UNAUTHORIZED");
  });
});

it("refuses AI summaries of threads the user can't read", async () => {
  await expectError(as(world.bystander).ai.thread.summary.generate({ messageId: world.message.id }), "NOT_FOUND");
});

it("refuses AI catch-ups of channels the user can't read", async () => {
  const input = { channelId: world.channelId, since: new Date(0) };

  await expectError(as(world.bystander).ai.channel.catchUp.generate(input), "NOT_FOUND");
  await expectError(as(world.outsider).ai.channel.catchUp.generate(input), "NOT_FOUND");
});

it("hides private channels from the channel list", async () => {
  const { workspaceId, member, bystander, outsider } = world;

  expect(await as(member).channel.list({ workspaceId })).toHaveLength(1);
  expect(await as(bystander).channel.list({ workspaceId })).toHaveLength(0);
  await expectError(as(outsider).channel.list({ workspaceId }), "NOT_FOUND");
});

it("lets only admins manage channels", async () => {
  const { workspaceId, channelId, member, admin } = world;

  await expectError(as(member).channel.create({ workspaceId, name: "secret" }), "FORBIDDEN");
  await expectError(as(member).channel.update({ channelId, name: "renamed" }), "FORBIDDEN");
  await expectError(as(member).channel.member.update({ channelId, userIds: [] }), "FORBIDDEN");
  await expectError(as(member).channel.delete({ channelId }), "FORBIDDEN");
  await expect(as(admin).channel.update({ channelId, name: "renamed" })).resolves.toMatchObject({ name: "renamed" });
});

it("lets only members listen to a workspace", async () => {
  const { workspaceId, bystander, outsider } = world;

  await expect(as(bystander).realtime.token({ type: "workspace", workspaceId })).resolves.toBeDefined();
  await expectError(as(outsider).realtime.token({ type: "workspace", workspaceId }), "NOT_FOUND");
});

describe("losing access", () => {
  it("applies as soon as someone is removed from the workspace", async () => {
    await as(world.admin).workspace.member.remove({ workspaceId: world.workspaceId, userId: world.member.id });

    for (const call of Object.values(channelCalls)) await expectError(call(world.member), "NOT_FOUND");
  });

  it("applies as soon as someone leaves the channel", async () => {
    await as(world.member).channel.leave({ channelId: world.channelId });

    await expectError(channelCalls["read messages"](world.member), "NOT_FOUND");
  });

  it("applies to an admin who becomes a member", async () => {
    await as(world.owner).workspace.member.updateRole({
      workspaceId: world.workspaceId,
      userId: world.admin.id,
      role: "member",
    });

    await expectError(channelCalls["read messages"](world.admin), "NOT_FOUND");
  });
});

describe("workspace roles", () => {
  it("protects the owner from admins", async () => {
    const { workspaceId, owner, admin } = world;

    await expectError(
      as(admin).workspace.member.updateRole({ workspaceId, userId: owner.id, role: "member" }),
      "FORBIDDEN"
    );
    await expect(as(admin).workspace.member.remove({ workspaceId, userId: owner.id })).rejects.toThrow();
    await expectError(as(admin).workspace.delete({ workspaceId }), "FORBIDDEN");
  });

  it("keeps members from managing people", async () => {
    const { workspaceId, member, bystander } = world;

    await expectError(
      as(member).workspace.member.updateRole({ workspaceId, userId: member.id, role: "admin" }),
      "FORBIDDEN"
    );
    await expectError(as(member).workspace.member.remove({ workspaceId, userId: bystander.id }), "FORBIDDEN");
    await expectError(as(member).workspace.invitation.list({ workspaceId }), "FORBIDDEN");
  });

  it("ties an invitation to its email address", async () => {
    const { workspaceId, owner, outsider } = world;
    const { id } = await as(owner).workspace.invitation.create({
      workspaceId,
      email: "someone-else@example.test",
      role: "member",
    });

    await expectError(as(outsider).workspace.invitation.accept({ invitationId: id }), "FORBIDDEN");
  });
});
