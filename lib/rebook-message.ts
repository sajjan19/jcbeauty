import type { Booking } from "./bookings";
import { careGuides, getService } from "./content";
import { fillIn } from "./message-wording";
import { wordingFor } from "./messages";
import { addDays, dateToIndex, formatDatePlain } from "./time";

/**
 * The text inviting a client back: when they were last in, and when it's
 * best to return for that kind of service (comeBackWeeks in content.ts).
 */
export function rebookMessage(
  last: Booking,
  today: string,
  kind: "rebook" | "secondvisit" = "rebook",
): string {
  // "November 16": the year only matters once it's about a year ago.
  const day = (date: string) =>
    dateToIndex(today) - dateToIndex(date) > 300
      ? formatDatePlain(date)
      : formatDatePlain(date).replace(/, \d{4}$/, "");

  const category = getService(last.service_slug)?.category;
  const weeks = careGuides.find((g) => g.category === category)?.comeBackWeeks;
  let every = "every few weeks";
  let due = "any time now";
  if (weeks) {
    const [soonest, latest] = weeks;
    const from = addDays(last.date, soonest * 7);
    const to = addDays(last.date, latest * 7);
    if (soonest === latest) {
      every = `about every ${soonest} weeks`;
      due = `around ${day(from)}`;
    } else {
      every = `every ${soonest} to ${latest} weeks`;
      // "December 14 to 28", or "November 28 to December 12".
      const sameMonth = from.slice(0, 7) === to.slice(0, 7);
      due = `${day(from)} to ${sameMonth ? Number(to.slice(8)) : day(to)}`;
    }
  }

  return fillIn(wordingFor(kind).body, {
    name: last.client_name.trim().split(" ")[0] || "there",
    service: last.service_name,
    date: day(last.date),
    every,
    due,
  });
}
