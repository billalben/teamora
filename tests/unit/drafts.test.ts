import { beforeEach, expect, it, vi } from "vitest";
import {
  draftKey,
  EMPTY_DRAFT,
  loadDraft,
  mergeDrafts,
  onReturnToComposer,
  returnToComposer,
  saveDraft,
} from "@/features/message/lib/drafts";
import { trimRichText } from "@/lib/rich-text/trim";

const paragraph = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });
const draft = (...lines: string[]) => ({
  content: { type: "doc" as const, content: lines.map(paragraph) },
  attachment: null,
});

let storage: Map<string, string>;

beforeEach(() => {
  storage = new Map();
  vi.stubGlobal("window", {
    localStorage: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key),
    },
  });
});

it("keeps a draft per user and conversation, and forgets empty ones", () => {
  const channel = draftKey({ userId: "u", channelId: "c" });

  expect(new Set([channel, draftKey({ userId: "v", channelId: "c" })]).size).toBe(2);
  expect(draftKey({ userId: "u", channelId: "c", threadId: "t" })).not.toBe(channel);

  saveDraft(channel, draft("Hello"));
  expect(loadDraft(channel)).toEqual(draft("Hello"));

  saveDraft(channel, draft("  "));
  expect(storage.size).toBe(0);
});

it("ignores a stored draft it can't read", () => {
  storage.set("broken", "{");
  storage.set("outdated", JSON.stringify({ content: "text" }));

  expect(loadDraft("broken")).toEqual(EMPTY_DRAFT);
  expect(loadDraft("outdated")).toEqual(EMPTY_DRAFT);
});

it("gives a failed message back without losing what was typed since", () => {
  const restore = vi.fn();
  const stop = onReturnToComposer("key", restore);

  returnToComposer("key", draft("Failed"));
  expect(restore).toHaveBeenCalledExactlyOnceWith(draft("Failed"));
  stop();

  saveDraft("key", draft("Typed since"));
  returnToComposer("key", draft("Failed"));
  expect(loadDraft("key")).toEqual(draft("Failed", "Typed since"));
  expect(mergeDrafts(draft("Failed"), EMPTY_DRAFT)).toEqual(draft("Failed"));
});

it("trims blank lines from the end only", () => {
  const blank = { type: "paragraph" };
  const content = [blank, paragraph("Hi"), blank, blank];

  expect(trimRichText({ type: "doc", content }).content).toEqual([blank, paragraph("Hi")]);
  expect(trimRichText({ type: "doc", content: [blank] }).content).toEqual([blank]);
});
