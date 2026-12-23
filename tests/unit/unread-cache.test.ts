import { describe, expect, it } from "vitest";
import { countMessage, markRead } from "@/lib/query/unread-cache";
import type { ChannelUnread } from "@/schemas/unread";

const at = (minute: number) => new Date(2026, 0, 15, 12, minute);

const unread = (overrides: Partial<ChannelUnread> = {}): ChannelUnread => ({
  channelId: "channel-1",
  unreadCount: 0,
  mentionCount: 1,
  lastReadAt: at(10),
  lastUnreadAt: null,
  ...overrides,
});

describe("countMessage", () => {
  it("counts a message once, even if a fetch already included it", () => {
    const once = countMessage(unread(), at(11));

    expect(once).toMatchObject({ unreadCount: 1, lastUnreadAt: at(11) });
    expect(countMessage(once, at(11))).toBe(once);
  });

  it("ignores a message that was read before its event arrived", () => {
    const current = unread();

    expect(countMessage(current, at(10))).toBe(current);
  });
});

describe("markRead", () => {
  it("clears messages, and leaves mentions to the server", () => {
    const current = unread({ unreadCount: 3, lastUnreadAt: at(13) });

    expect(markRead(current, at(13))).toMatchObject({ unreadCount: 0, mentionCount: 1, lastReadAt: at(13) });
  });

  it("never moves back", () => {
    const current = unread({ unreadCount: 3 });

    expect(markRead(current, at(9))).toBe(current);
  });
});
