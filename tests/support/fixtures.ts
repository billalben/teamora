import { randomUUID } from "node:crypto";
import { createRouterClient, ORPCError } from "@orpc/server";
import { expect } from "vitest";
import type { RichText } from "@/schemas/message";
import { auth } from "@/server/auth";
import { prisma } from "@/server/prisma";
import { router } from "@/server/router";
import { session } from "./session";

const client = createRouterClient(router, { context: () => ({ request: new Request("http://localhost/rpc") }) });

export type TestUser = Awaited<ReturnType<typeof createUser>>;

/** Signs up a real user, so procedures go through the real session check. */
async function createUser(name: string) {
  const email = `${randomUUID()}@example.test`;
  const { headers, response } = await auth.api.signUpEmail({
    body: { name, email, password: randomUUID() },
    returnHeaders: true,
  });
  const cookie = headers
    .getSetCookie()
    .map((value) => value.split(";")[0])
    .join("; ");

  return { id: response.user.id, email, cookie };
}

/** The API as seen by this user, or by a signed-out visitor. */
export function as(user: TestUser | null) {
  session.headers = new Headers(user ? { cookie: user.cookie } : {});

  return client;
}

export const text = (value: string): RichText => ({
  type: "doc",
  content: [{ type: "paragraph", content: [{ type: "text", text: value }] }],
});

export const mentioning = (...users: { id: string }[]): RichText => ({
  type: "doc",
  content: [
    { type: "paragraph", content: users.map(({ id }) => ({ type: "mention", attrs: { id, label: "Someone" } })) },
  ],
});

export async function expectError(call: Promise<unknown>, code: string) {
  const error = await call.then(
    () => null,
    (reason: unknown) => reason
  );

  expect(error).toBeInstanceOf(ORPCError);
  expect((error as ORPCError<string, unknown>).code).toBe(code);
}

async function join(owner: TestUser, user: TestUser, workspaceId: string, role: "admin" | "member") {
  const { id } = await as(owner).workspace.invitation.create({ workspaceId, email: user.email, role });
  await as(user).workspace.invitation.accept({ invitationId: id });
}

export function createAttachment(uploader: TestUser) {
  const key = randomUUID();

  return prisma.attachment.create({ data: { key, url: `https://files.example.test/${key}`, uploaderId: uploader.id } });
}

/**
 * A workspace with one person per role. `member` was added to the channel,
 * `bystander` is in the workspace but not in the channel, and `outsider` is in
 * neither.
 */
export async function createWorkspace() {
  const [owner, admin, member, bystander, outsider] = await Promise.all(
    ["Olivia", "Adam", "Mia", "Ben", "Zoe"].map(createUser)
  );
  const workspace = await as(owner).workspace.create({ name: "Acme" });

  await join(owner, admin, workspace.id, "admin");
  await join(owner, member, workspace.id, "member");
  await join(owner, bystander, workspace.id, "member");

  const channel = await as(owner).channel.create({ workspaceId: workspace.id, name: "design" });
  await as(owner).channel.member.update({ channelId: channel.id, userIds: [owner.id, member.id] });

  const message = await as(member).message.create({ channelId: channel.id, content: text("Hello") });

  return { workspaceId: workspace.id, channelId: channel.id, message, owner, admin, member, bystander, outsider };
}
