import { describe, expect, it } from "vitest";
import { formatDay, formatMessageTime } from "@/features/message/lib/format-time";
import { groupMessages } from "@/features/message/lib/group-messages";
import { messagePath } from "@/features/message/lib/message-link";
import { createMessage } from "@/tests/support/messages";

const at = (day: number, hours: number, minutes = 0) => new Date(2026, 0, day, hours, minutes);
const theo = { id: "user-2", name: "Theo", image: null };

describe("groupMessages", () => {
  const layout = (...args: Parameters<typeof groupMessages>) =>
    groupMessages(...args).map(({ startsDay, startsGroup }) => ({ startsDay, startsGroup }));

  it("groups messages one person sent within five minutes", () => {
    expect(
      layout([
        createMessage("1", { createdAt: at(15, 12, 0) }),
        createMessage("2", { createdAt: at(15, 12, 4) }),
        createMessage("3", { createdAt: at(15, 12, 9) }),
        createMessage("4", { createdAt: at(15, 12, 10), author: theo }),
      ])
    ).toEqual([
      { startsDay: true, startsGroup: true },
      { startsDay: false, startsGroup: false },
      { startsDay: false, startsGroup: true },
      { startsDay: false, startsGroup: true },
    ]);
  });

  it("starts a group with each day, even minutes apart", () => {
    const messages = [
      createMessage("1", { createdAt: at(15, 23, 59) }),
      createMessage("2", { createdAt: at(16, 0, 1) }),
    ];

    expect(layout(messages)[1]).toEqual({ startsDay: true, startsGroup: true });
  });

  it("doesn't repeat the date of the message shown before the list", () => {
    const parent = createMessage("parent", { createdAt: at(15, 12) });

    expect(layout([createMessage("reply", { createdAt: at(15, 12, 1) })], parent)).toEqual([
      { startsDay: false, startsGroup: true },
    ]);
  });
});

it("formats recent times relative to now, and older ones as the time of day", () => {
  const now = at(15, 12, 30);

  expect(formatMessageTime(at(15, 12, 30), now)).toBe("just now");
  expect(formatMessageTime(at(15, 12, 5), now)).toBe("25 min ago");
  expect(formatMessageTime(at(15, 9, 5), now)).toBe("09:05");
});

it("names the last two days, and adds the year to older ones only when it differs", () => {
  const now = at(15, 12);

  expect(formatDay(at(15, 0), now)).toBe("Today");
  expect(formatDay(at(14, 23, 59), now)).toBe("Yesterday");
  expect(formatDay(at(5, 12), now)).toMatch(/^Monday,? 5 January$/);
  expect(formatDay(new Date(2025, 11, 31), now)).toBe("31 December 2025");
});

it("links a reply through its thread", () => {
  expect(messagePath("w", createMessage("m", { channelId: "c" }))).toBe("/workspace/w/channel/c?message=m");
  expect(messagePath("w", createMessage("m", { channelId: "c", threadId: "t" }))).toBe(
    "/workspace/w/channel/c?thread=t&message=m"
  );
});
