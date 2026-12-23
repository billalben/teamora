import { beforeEach, describe, expect, it, vi } from "vitest";
import { GUEST_LIFETIME_MS } from "@/lib/guest";
import { jsonToMarkdown } from "@/lib/rich-text/json-to-md";
import { messageContentSchema } from "@/schemas/message";
import { auth } from "@/server/auth";
import { DEMO_EMAIL_DOMAIN, SAMPLE_CHANNELS } from "@/server/demo/content";
import { prisma } from "@/server/prisma";
import { deleteExpiredGuests } from "@/server/services/guests";
import { utapi } from "@/server/uploadthing";
import { as, createAttachment, createWorkspace, expectError, text } from "@/tests/support/fixtures";
import { session } from "@/tests/support/session";

/** Starts a demo as a new visitor and returns the guest with their session. */
async function startDemo() {
  session.cookies.clear();
  const { path } = await as(null).demo.start();

  const cookie = [...session.cookies].map(([name, value]) => `${name}=${encodeURIComponent(value)}`).join("; ");
  const current = await auth.api.getSession({ headers: new Headers({ cookie }) });
  const guest = { id: current!.user.id, email: current!.user.email, cookie };
  const [workspace] = await as(guest).workspace.list();

  return { guest, workspace, path };
}

const expire = (userId: string) =>
  prisma.user.update({ where: { id: userId }, data: { createdAt: new Date(Date.now() - GUEST_LIFETIME_MS - 1_000) } });

const signUpBody = () => ({
  name: "Nora",
  email: `${crypto.randomUUID()}@example.test`,
  password: crypto.randomUUID(),
});

beforeEach(() => {
  vi.mocked(utapi.deleteFiles).mockClear();
});

it("gives a visitor a full workspace they own", async () => {
  const { guest, workspace, path } = await startDemo();
  const channels = await as(guest).channel.list({ workspaceId: workspace.id });
  const members = await as(guest).workspace.member.list({ workspaceId: workspace.id });
  const launch = channels.find(({ name }) => name === "launch-offline-mode")!;
  const { items } = await as(guest).message.list({ channelId: launch.id });

  expect(path).toBe(`/workspace/${workspace.id}/channel/${launch.id}`);
  expect(workspace.role).toBe("owner");
  expect(channels).toHaveLength(SAMPLE_CHANNELS.length);
  expect(members).toHaveLength(6);
  expect(items.some(({ replyCount }) => replyCount > 0)).toBe(true);
  await as(guest).message.create({ channelId: launch.id, content: text("Hello from a guest") });
});

it("leaves a visitor something unread, with a mention", async () => {
  const { guest, workspace } = await startDemo();
  const unread = await as(guest).channel.unread.list({ workspaceId: workspace.id });
  const mentions = await as(guest).mention.list({ workspaceId: workspace.id });

  expect(unread.reduce((total, { unreadCount }) => total + unreadCount, 0)).toBe(
    SAMPLE_CHANNELS.reduce((total, channel) => total + channel.unread, 0)
  );
  expect(unread.reduce((total, { mentionCount }) => total + mentionCount, 0)).toBe(1);
  expect(mentions.map(({ isRead }) => isRead)).toEqual([false, true]);
  expect(jsonToMarkdown(mentions[0].message.content!)).toContain("@Guest");
});

it("keeps visitors apart", async () => {
  const [first, second] = [await startDemo(), await startDemo()];
  const [channel] = await as(first.guest).channel.list({ workspaceId: first.workspace.id });

  expect(first.workspace.id).not.toBe(second.workspace.id);
  await expectError(as(second.guest).channel.list({ workspaceId: first.workspace.id }), "NOT_FOUND");
  await expectError(as(second.guest).message.list({ channelId: channel.id }), "NOT_FOUND");
});

it("keeps the session of someone who is already signed in", async () => {
  const { guest } = await startDemo();
  session.cookies.clear();
  await as(guest).demo.start();

  expect(session.cookies.size).toBe(0);
  expect(await as(guest).workspace.list()).toHaveLength(1);
});

it("can't be started by another site", async () => {
  const client = as(null);
  session.headers.set("sec-fetch-site", "cross-site");

  await expectError(client.demo.start(), "FORBIDDEN");
});

describe("cleanup", () => {
  it("deletes expired guests with their workspace and files, and nothing else", async () => {
    const [expired, active] = [await startDemo(), await startDemo()];
    const world = await createWorkspace();
    const [channel] = await as(expired.guest).channel.list({ workspaceId: expired.workspace.id });
    const [sent, unsent] = [await createAttachment(expired.guest), await createAttachment(expired.guest)];
    const kept = await createAttachment(world.member);
    await as(expired.guest).message.create({ channelId: channel.id, content: text("Hi"), attachmentId: sent.id });
    await Promise.all([expire(expired.guest.id), expire(world.owner.id)]);

    await deleteExpiredGuests();

    expect(await prisma.user.count({ where: { id: expired.guest.id } })).toBe(0);
    expect(await prisma.organization.count({ where: { id: expired.workspace.id } })).toBe(0);
    expect(await as(active.guest).channel.list({ workspaceId: active.workspace.id })).not.toHaveLength(0);
    expect(await as(world.owner).workspace.list()).toHaveLength(1);

    const deletedKeys = vi.mocked(utapi.deleteFiles).mock.calls.flatMap(([keys]) => keys);
    expect(deletedKeys.toSorted()).toEqual([sent.key, unsent.key].toSorted());
    expect(deletedKeys).not.toContain(kept.key);
  });

  it("deletes the demo when a guest creates an account", async () => {
    const { guest, workspace } = await startDemo();
    await auth.api.signUpEmail({ body: signUpBody(), headers: new Headers({ cookie: guest.cookie }) });

    expect(await prisma.user.count({ where: { id: guest.id } })).toBe(0);
    expect(await prisma.organization.count({ where: { id: workspace.id } })).toBe(0);
  });
});

it("closes the public guest endpoints and reserves the demo's email addresses", async () => {
  const response = await auth.handler(
    new Request("http://localhost:3000/api/auth/sign-in/anonymous", {
      method: "POST",
      headers: { origin: "http://localhost:3000", "content-type": "application/json" },
      body: "{}",
    })
  );

  expect(response.status).toBe(404);
  await expect(
    auth.api.signUpEmail({ body: { ...signUpBody(), email: `someone@${DEMO_EMAIL_DOMAIN.toUpperCase()}` } })
  ).rejects.toThrow("can't be used");
});

it("only contains messages the editor can show, from people in the channel", () => {
  for (const { name, members, messages } of SAMPLE_CHANNELS) {
    for (const message of messages.flatMap((message) => [message, ...(message.replies ?? [])])) {
      expect(messageContentSchema.safeParse(message.content).success).toBe(true);
      expect(jsonToMarkdown(message.content)).not.toBe("");

      for (const person of [message.from, ...Object.values(message.reactions ?? {}).flat()]) {
        expect(members, `${person} in ${name}`).toContain(person);
      }
    }
  }
});
