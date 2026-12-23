import { differenceInMinutes, isSameDay } from "date-fns";
import type { Message } from "@/schemas/message";

const GROUP_WINDOW_MINUTES = 5;

export type MessageListItem<T extends Message> = {
  message: T;
  /** First message of a day, shown under a date. */
  startsDay: boolean;
  /** Shows the author. Later messages from the same person follow without it. */
  startsGroup: boolean;
};

/** Expects messages from oldest to newest. `previous` is the one shown before them, if any. */
export function groupMessages<T extends Message>(messages: T[], previous?: Message): MessageListItem<T>[] {
  return messages.map((message, index) => {
    const before = index > 0 ? messages[index - 1] : undefined;
    const lastShown = before ?? previous;
    const startsDay = !lastShown || !isSameDay(lastShown.createdAt, message.createdAt);

    return {
      message,
      startsDay,
      startsGroup:
        startsDay ||
        before?.author.id !== message.author.id ||
        differenceInMinutes(message.createdAt, before.createdAt) >= GROUP_WINDOW_MINUTES,
    };
  });
}
