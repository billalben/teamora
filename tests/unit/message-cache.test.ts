import { QueryClient } from "@tanstack/react-query";
import { beforeEach, describe, expect, it } from "vitest";
import { addMessage, pauseMessageRefetches, setMessage, toggleReaction } from "@/lib/query/message-cache";
import {
  type InfiniteMessages,
  messageListInfiniteKey,
  type ThreadMessages,
  threadMessagesKey,
} from "@/lib/query/message-keys";
import { createMessage } from "@/tests/support/messages";

const channelId = "channel-1";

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

it("updates a message in the channel and its thread", () => {
  setMessage(queryClient, createMessage("parent", { content: null }));

  expect(channelMessages().find(({ id }) => id === "parent")?.content).toBeNull();
  expect(thread("parent").parent.content).toBeNull();
});

it("stops a refetch during an optimistic update, and runs it afterwards", async () => {
  const queryKey = messageListInfiniteKey(channelId);
  const state = () => queryClient.getQueryState(queryKey);

  void queryClient.fetchQuery({ queryKey, queryFn: () => new Promise(() => {}), staleTime: 0 }).catch(() => {});
  expect(state()?.fetchStatus).toBe("fetching");

  const resume = await pauseMessageRefetches(queryClient, createMessage("parent"));
  expect(state()).toMatchObject({ fetchStatus: "idle", isInvalidated: false });

  resume();
  expect(state()?.isInvalidated).toBe(true);
});

it("toggles only the user's own reaction", () => {
  const theirs = { emoji: "👍", userId: "user-2" };
  const added = toggleReaction([theirs], "👍", "user-1");

  expect(added).toEqual([theirs, { emoji: "👍", userId: "user-1" }]);
  expect(toggleReaction(added, "👍", "user-1")).toEqual([theirs]);
});
