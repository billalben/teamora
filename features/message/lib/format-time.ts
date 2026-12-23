import { differenceInCalendarDays, differenceInMinutes, isSameYear } from "date-fns";

const time = new Intl.DateTimeFormat("en-GB", { timeStyle: "short" });
const fullDate = new Intl.DateTimeFormat("en-GB", { dateStyle: "full", timeStyle: "short" });
const day = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" });
const dayAndYear = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" });

export const formatClockTime = (date: Date) => time.format(date);
export const formatFullDate = (date: Date) => fullDate.format(date);

/** Relative for the last hour, then the time of day: the list already shows the date. */
export function formatMessageTime(date: Date, now: Date) {
  const minutes = differenceInMinutes(now, date);

  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;

  return formatClockTime(date);
}

export function formatDay(date: Date, now: Date) {
  const daysAgo = differenceInCalendarDays(now, date);

  if (daysAgo === 0) return "Today";
  if (daysAgo === 1) return "Yesterday";

  return isSameYear(date, now) ? day.format(date) : dayAndYear.format(date);
}
