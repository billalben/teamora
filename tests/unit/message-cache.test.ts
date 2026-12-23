import { QueryClient } from "@tanstack/react-query";
import { beforeEach, describe, expect, it } from "vitest";
import {
  addMessage,
  buildOptimisticMessage,
  replaceOptimisticMessage,
  setMessage,
  snapshotMessages,
  toggleReaction,
} from "@/lib/query/message-cache";
import {
  type InfiniteMessages,
  messageListInfiniteKey,
  type ThreadMessages,
  threadMessagesKey,
} from "@/lib/query/message-keys";
import type { Message } from "@/schemas/message";

const author = { id: "user-1", name: "Mia", image: null };
const channelId = "channel-1";

const createMessage = (id: string, overrides: Partial<Message> = {}): Message => ({
  ...buildOptimisticMessage({ content: { type: "doc" }, channelId, author }),
  id,
  ...overrides,
});

let queryClient: QueryClient;

const channelMessages = () =>
  queryClient.getQueryData<InfiniteMessages>(messageListInfiniteKey(channelId))!.pages.flatMap(({ items }) => items);
const thread = (id: string) => queryClient.getQueryData<ThreadMessages>(threadMessagesKey(id))!;

beforeEach(() => {
  queryClient = new QueryClient();
  const parent = createMessage("parent");

  queryClient.setQueryData<InfiniteMessages>(messageListInfiniteKey(channelId), {
    pages: [
      { items: [createMessage("newest")], nextCursor: "newest" },
      { items: [parent], nextCursor: null },
    ],
    pageParams: [undefined, "newest"],
  });
  queryClient.setQueryData<ThreadMessages>(threadMessagesKey("parent"), { parent, messages: [] });
});

describe("addMessage", () => {
  it("puts a message first, and ignores one it already has", () => {
    addMessage(queryClient, createMessage("added"));
    addMessage(queryClient, createMessage("added"));

    expect(channelMessages().map(({ id }) => id)).toEqual(["added", "newest", "parent"]);
  });

  it("puts a reply in its thread and counts it on the parent, in both places", () => {
    addMessage(queryClient, createMessage("reply", { threadId: "parent" }));

    expect(thread("parent").messages.map(({ id }) => id)).toEqual(["reply"]);
    expect(thread("parent").parent.replyCount).toBe(1);
    expect(channelMessages().find(({ id }) => id === "parent")?.replyCount).toBe(1);
    expect(channelMessages()).toHaveLength(2);
  });
});

it("replaces an optimistic message without duplicating it", () => {
  addMessage(queryClient, createMessage("optimistic"));
  replaceOptimisticMessage(queryClient, "optimistic", createMessage("saved"));

  expect(channelMessages().map(({ id }) => id)).toEqual(["saved", "newest", "parent"]);
});

it("updates a message in the channel and its thread", () => {
  setMessage(queryClient, createMessage("parent", { content: null }));

  expect(channelMessages().find(({ id }) => id === "parent")?.content).toBeNull();
  expect(thread("parent").parent.content).toBeNull();
});

it("rolls back to the snapshot", async () => {
  const before = channelMessages();
  const rollback = await snapshotMessages(queryClient, createMessage("failed"));

  addMessage(queryClient, createMessage("failed"));
  rollback();

  expect(channelMessages()).toEqual(before);
});

it("toggles only the user's own reaction", () => {
  const theirs = { emoji: "👍", userId: "user-2" };
  const added = toggleReaction([theirs], "👍", "user-1");

  expect(added).toEqual([theirs, { emoji: "👍", userId: "user-1" }]);
  expect(toggleReaction(added, "👍", "user-1")).toEqual([theirs]);
});
