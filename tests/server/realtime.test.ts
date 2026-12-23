import { beforeEach, describe, expect, it, vi } from "vitest";
import { channelRoom, workspaceRoom } from "@/lib/realtime/rooms";
import { notifyRoom } from "@/server/services/realtime";
import { as, createWorkspace, text } from "@/tests/support/fixtures";

let world: Awaited<ReturnType<typeof createWorkspace>>;

beforeEach(async () => {
  world = await createWorkspace();
  vi.mocked(notifyRoom).mockClear();
});

it("publishes new messages to the channel", async () => {
  const { channelId, member } = world;
  const message = await as(member).message.create({ channelId, content: text("Live") });

  expect(notifyRoom).toHaveBeenCalledWith(channelRoom(channelId), {
    event: { type: "message:created", payload: { message } },
  });
});

it("tells only people who can read the channel that something was posted", async () => {
  const { workspaceId, channelId, owner, admin, member } = world;
  const { createdAt } = await as(member).message.create({ channelId, content: text("Private") });

  const workspaceCalls = vi.mocked(notifyRoom).mock.calls.filter(([room]) => room === workspaceRoom(workspaceId));

  expect(workspaceCalls).toEqual([
    [
      workspaceRoom(workspaceId),
      {
        event: { type: "message:posted", payload: { channelId, authorId: member.id, createdAt } },
        recipients: expect.toSatisfy(
          (ids: string[]) => ids.toSorted().join() === [owner.id, admin.id, member.id].toSorted().join()
        ),
      },
    ],
  ]);
});

it("publishes a deleted message without its content", async () => {
  const { channelId, member, message } = world;
  await as(member).message.delete({ messageId: message.id });

  expect(notifyRoom).toHaveBeenCalledWith(channelRoom(channelId), {
    event: {
      type: "message:updated",
      payload: { message: expect.objectContaining({ id: message.id, content: null }) },
    },
  });
});

describe("disconnects people who lose access", () => {
  it("when they are removed from the workspace", async () => {
    const { workspaceId, channelId, owner, member } = world;
    await as(owner).workspace.member.remove({ workspaceId, userId: member.id });

    expect(notifyRoom).toHaveBeenCalledWith(
      workspaceRoom(workspaceId),
      expect.objectContaining({ disconnect: [member.id] })
    );
    expect(notifyRoom).toHaveBeenCalledWith(channelRoom(channelId), { disconnect: [member.id] });
  });

  it("when they are removed from the channel", async () => {
    const { channelId, owner, member } = world;
    await as(owner).channel.member.update({ channelId, userIds: [] });

    expect(notifyRoom).toHaveBeenCalledWith(channelRoom(channelId), { disconnect: [member.id] });
  });

  it("when an admin becomes a member", async () => {
    const { workspaceId, channelId, owner, admin } = world;
    await as(owner).workspace.member.updateRole({ workspaceId, userId: admin.id, role: "member" });

    expect(notifyRoom).toHaveBeenCalledWith(channelRoom(channelId), { disconnect: [admin.id] });
  });

  it("when the workspace is deleted", async () => {
    const { workspaceId, channelId, owner } = world;
    await as(owner).workspace.delete({ workspaceId });

    expect(notifyRoom).toHaveBeenCalledWith(channelRoom(channelId), { disconnect: "everyone" });
    expect(notifyRoom).toHaveBeenCalledWith(workspaceRoom(workspaceId), {
      event: { type: "workspace:deleted" },
      disconnect: "everyone",
    });
  });
});
