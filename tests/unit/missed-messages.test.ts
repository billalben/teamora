import { expect, it } from "vitest";
import { findMissed } from "@/features/unread/lib/missed-messages";
import { createMessage } from "@/tests/support/messages";

const at = (minute: number) => new Date(2026, 0, 15, 12, minute);
const message = (minute: number, overrides = {}) =>
  createMessage(`message-${minute}`, { createdAt: at(minute), ...overrides });
const mine = { author: { id: "me", name: "Me", image: null } };

const find = (messages: ReturnType<typeof message>[], options: { until?: Date; hasOlder?: boolean } = {}) =>
  findMissed({ messages, since: at(10), until: null, currentUserId: "me", hasOlder: false, ...options });

it("starts at the first new message that still exists", () => {
  const messages = [message(9), message(11, { deletedAt: at(12) }), message(12), message(13)];

  expect(find(messages)).toEqual({ firstNewId: "message-12", missed: { since: at(10), count: 2, isMore: false } });
});

it("doesn't count messages that came in while reading", () => {
  expect(find([message(11), message(12)], { until: at(11) }).missed?.count).toBe(1);
});

it("has nothing to show once the reader has answered", () => {
  expect(find([message(11), message(12, mine), message(13)])).toEqual({ firstNewId: null, missed: null });
});

it("knows when the first new message isn't loaded", () => {
  expect(find([message(11), message(12)], { hasOlder: true })).toEqual({
    firstNewId: null,
    missed: { since: at(10), count: 2, isMore: true },
  });
  expect(find([message(9), message(12)], { hasOlder: true }).firstNewId).toBe("message-12");
});
