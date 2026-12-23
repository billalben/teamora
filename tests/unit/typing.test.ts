import { expect, it } from "vitest";
import { describeTyping, startTyping, stopTyping, TYPING_LIFETIME_MS } from "@/features/message/lib/typing";

it("keeps one entry per person and conversation, and renews it", () => {
  const once = startTyping([], { userId: "mia", threadId: null }, 0);
  const typists = startTyping(startTyping(once, { userId: "mia", threadId: "thread" }, 0), once[0], 1_000);

  expect(typists).toEqual([
    { userId: "mia", threadId: "thread", expiresAt: TYPING_LIFETIME_MS },
    { userId: "mia", threadId: null, expiresAt: TYPING_LIFETIME_MS + 1_000 },
  ]);
  expect(stopTyping(typists, { userId: "mia", threadId: null })).toHaveLength(1);
  expect(stopTyping(typists, { userId: "ben", threadId: null })).toBe(typists);
});

it("names up to two people", () => {
  expect(describeTyping([])).toBeNull();
  expect(describeTyping(["Mia"])).toBe("Mia is typing…");
  expect(describeTyping(["Mia", "Ben"])).toBe("Mia and Ben are typing…");
  expect(describeTyping(["Mia", "Ben", "Zoe"])).toBe("Several people are typing…");
});
