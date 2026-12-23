import { beforeEach, describe, expect, it } from "vitest";
import { as, createWorkspace, expectError, mentioning, type TestUser, text } from "@/tests/support/fixtures";

let world: Awaited<ReturnType<typeof createWorkspace>>;

beforeEach(async () => {
  world = await createWorkspace();
});

const post = (user: TestUser, content = text("News"), threadId?: string) =>
  as(user).message.create({ channelId: world.channelId, content, threadId });

const search = async (user: TestUser, query: string, filters: { channelId?: string; authorId?: string } = {}) => {
  const { results } = await as(user).message.search({ workspaceId: world.workspaceId, query, ...filters });

  return results.map(({ message }) => message.id);
};

describe("search access", () => {
  it("never finds messages in channels the user can't open", async () => {
    const { workspaceId, channelId, admin, member, bystander, outsider } = world;
    const { id } = await post(member, text("The secret launch code"));

    expect(await search(member, "secret")).toEqual([id]);
    expect(await search(admin, "secret")).toEqual([id]);
    expect(await search(bystander, "secret")).toEqual([]);
    // Naming the channel or the author reveals nothing either.
    expect(await search(bystander, "", { channelId })).toEqual([]);
    expect(await search(bystander, "", { authorId: member.id })).toEqual([]);
    await expectError(as(outsider).message.search({ workspaceId, query: "secret" }), "NOT_FOUND");
  });

  it("stops with access to the channel", async () => {
    await as(world.member).channel.leave({ channelId: world.channelId });

    expect(await search(world.member, "hello")).toEqual([]);
  });

  it("stays inside the workspace", async () => {
    const other = await createWorkspace();

    expect(await search(world.owner, "hello")).toEqual([world.message.id]);
    expect(await search(world.owner, "", { channelId: other.channelId })).toEqual([]);
  });
});

describe("search results", () => {
  it("match the start of every word, in any order, case or accent", async () => {
    const { owner, member } = world;
    const { id } = await post(member, text("Résumé for offline-mode is in app/sync.tsx"));

    for (const query of ["resume", "RÉSUMÉ", "mode offline", "off res", "sync.tsx", "tsx"]) {
      expect(await search(owner, query), query).toEqual([id]);
    }
    for (const query of ["resume tomorrow", "ync"]) expect(await search(owner, query), query).toEqual([]);
  });

  it("treat the query as words, never as search syntax", async () => {
    for (const query of ["hello & !", "'hello':*", "hello | (", "\\ hello"]) {
      expect(await search(world.owner, query), query).toEqual([world.message.id]);
    }
  });

  it("include replies and mentioned names, newest first", async () => {
    const { owner, member, message } = world;
    const reply = await post(member, text("Hello again"), message.id);
    const mention = await post(member, mentioning(owner));

    expect(await search(owner, "hello")).toEqual([reply.id, message.id]);
    expect(await search(owner, "someone")).toEqual([mention.id]);
  });

  it("follow edits and deletions", async () => {
    const { owner, member, message } = world;
    await as(member).message.update({ messageId: message.id, content: text("Goodbye") });
    expect(await search(owner, "hello")).toEqual([]);
    expect(await search(owner, "goodbye")).toEqual([message.id]);

    await as(member).message.delete({ messageId: message.id });
    expect(await search(owner, "goodbye")).toEqual([]);
  });

  it("can be narrowed to an author", async () => {
    const { owner, member, message } = world;
    const { id } = await post(owner, text("Hello back"));

    expect(await search(owner, "hello", { authorId: owner.id })).toEqual([id]);
    expect(await search(owner, "", { authorId: member.id })).toEqual([message.id]);
  });

  it("survive a very long word", async () => {
    const { owner, member } = world;
    const { id } = await post(member, text("x".repeat(5_000)));

    expect(await search(owner, "x".repeat(200))).toEqual([id]);
  });
});
