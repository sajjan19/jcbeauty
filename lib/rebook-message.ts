import type { Booking } from "./bookings";
import { careGuides, getService } from "./content";
import { fillIn } from "./message-wording";
import { wordingFor } from "./messages";
import { addDays, dateToIndex, formatDatePlain } from "./time";

/**
 * The text inviting a client back: when they were last in, and when it's
 * best to return for that kind of service (comeBackWeeks in content.ts).
 */
export function rebookMessage(last: Booking, today: string): string {
  // "November 16": the year only matters once it's about a year ago.
  const day = (date: string) =>
    dateToIndex(today) - dateToIndex(date) > 300
      ? formatDatePlain(date)
      : formatDatePlain(date).replace(/, \d{4}$/, "");

  const category = getService(last.service_slug)?.category;
  const weeks = careGuides.find((g) => g.category === category)?.comeBackWeeks;
  let every = "every few weeks";
  let due = "it's a good time for your next one";
  if (weeks) {
    const [soonest, latest] = weeks;
    const from = addDays(last.date, soonest * 7);
    const to = addDays(last.date, latest * 7);
    const verb = to < today ? "was" : "is";
    if (soonest === latest) {
      every = `about every ${soonest} weeks`;
      due = `your next one ${verb} due around ${day(from)}`;
    } else {
      every = `every ${soonest} to ${latest} weeks`;
      due = `your next one ${verb} due between ${day(from)} and ${day(to)}`;
    }
  }

  return fillIn(wordingFor("rebook").body, {
    name: last.client_name.trim().split(" ")[0] || "there",
    service: last.service_name,
    date: day(last.date),
    every,
    due,
  });
}
