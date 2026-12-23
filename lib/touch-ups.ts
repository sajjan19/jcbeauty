import "server-only";

import type { Booking } from "./bookings";
import { careGuides, getService, type ServiceCategory } from "./content";
import { db } from "./db";
import { offeredServices } from "./site-content";
import { addDays } from "./time";

/**
 * "Time for a touch-up?": when a client's last brow, lash or skin visit was
 * long enough ago that it's due again (touchUpWeeks in lib/content.ts) and
 * they have nothing of that kind booked.
 *
 * Used by their account page (a card with a Book button) and by the
 * scheduled emails (one reminder per visit, see scheduled-emails.ts).
 */

export type TouchUp = {
  category: ServiceCategory;
  /** "brow touch-up", for headings. */
  name: string;
  /** Their last visit of this kind, which the Book button repeats. */
  last: Booking;
  /** When it's due again, YYYY-MM-DD. */
  due: string;
  weeks: number;
};

const categoryOf = (b: Booking) => getService(b.service_slug)?.category;

/** Each kind of service a client has had, and when it's due again. */
export function touchUpsFromBookings(bookings: Booking[], today: string): TouchUp[] {
  const result: TouchUp[] = [];
  const offered = new Set(offeredServices().map((s) => s.slug));
  for (const guide of careGuides) {
    const ofKind = bookings.filter((b) => categoryOf(b) === guide.category);
    const booked = ofKind.some((b) => b.date >= today && b.status !== "cancelled");
    if (booked) continue;
    const last = ofKind
      .filter((b) => b.date < today && b.status === "confirmed")
      .sort((a, b) => b.date.localeCompare(a.date) || b.start_minutes - a.start_minutes)[0];
    // Nothing to book again if she has stopped offering it.
    if (!last || !offered.has(last.service_slug)) continue;
    result.push({
      category: guide.category,
      name: guide.touchUpName,
      last,
      due: addDays(last.date, guide.touchUpWeeks * 7),
      weeks: guide.touchUpWeeks,
    });
  }
  return result.sort((a, b) => a.due.localeCompare(b.due));
}

/** What to show on a client's account: due within two weeks, or overdue. */
export function touchUpsToShow(bookings: Booking[], today: string): TouchUp[] {
  const soon = addDays(today, 14);
  return touchUpsFromBookings(bookings, today).filter((t) => t.due <= soon);
}

/**
 * Who to email today: due today or in the last two weeks (so switching
 * this on doesn't email everyone who visited months ago), real email
 * addresses only, one per client per kind of service.
 */
export function touchUpsDueForEmail(today: string): TouchUp[] {
  const from = addDays(today, -14);
  const rows = db
    .prepare(
      `SELECT * FROM bookings
       WHERE email <> '' AND LOWER(email) NOT LIKE '%@example.com'
       ORDER BY date`,
    )
    .all() as Booking[];

  const byClient = new Map<string, Booking[]>();
  for (const b of rows) {
    const key = b.email.trim().toLowerCase();
    byClient.set(key, [...(byClient.get(key) ?? []), b]);
  }

  const due: TouchUp[] = [];
  for (const bookings of byClient.values()) {
    for (const t of touchUpsFromBookings(bookings, today)) {
      if (t.due <= today && t.due >= from) due.push(t);
    }
  }
  return due;
}
