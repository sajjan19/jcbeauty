import "server-only";

import type { Booking } from "./bookings";
import { visitOf } from "./bookings";
import { sendBookingEmail, type BookingEmailKind } from "./booking-emails";
import { db } from "./db";
import { touchUpsDueForEmail } from "./touch-ups";
import { addDays, studioNow } from "./time";

/**
 * The automatic emails, checked every few minutes (see instrumentation.ts):
 *
 * - reminder:  confirmed appointments tomorrow, from 10 AM the day before.
 *              A same-day booking skips it; its confirmation just went out.
 * - aftercare: two hours after a confirmed appointment ends, until 9 PM;
 *              anything later goes out from 9 AM the next morning.
 * - touchup:   once a visit is due again (lib/touch-ups.ts) and nothing of
 *              that kind is booked, between 10 AM and 7 PM. Once per visit.
 *
 * Each booking gets each email at most once (booking_emails), and sample
 * bookings (example.com) never get any.
 */

const REMINDER_FROM = 10 * 60;
const AFTERCARE_DELAY = 120;
const QUIET_FROM = 21 * 60;
const QUIET_UNTIL = 9 * 60;
const TOUCHUP_FROM = 10 * 60;
const TOUCHUP_UNTIL = 19 * 60;

export async function runScheduledEmails(): Promise<{
  reminders: number;
  aftercare: number;
  touchups: number;
}> {
  const now = studioNow();
  const tomorrow = addDays(now.date, 1);
  const yesterday = addDays(now.date, -1);

  const candidates = db
    .prepare(
      `SELECT * FROM bookings
       WHERE status = 'confirmed'
         AND email <> ''
         AND LOWER(email) NOT LIKE '%@example.com'
         AND date BETWEEN ? AND ?`,
    )
    .all(yesterday, tomorrow) as Booking[];

  let reminders = 0;
  let aftercare = 0;

  for (const b of candidates) {
    // A visit of several services gets one reminder, covering them all.
    const firstOfVisit = visitOf(b)[0].id === b.id;
    if (b.date === tomorrow && now.minutes >= REMINDER_FROM && firstOfVisit) {
      if (await sendOnce(b, "reminder")) reminders++;
    }

    const afterDue =
      (b.date === now.date &&
        now.minutes >= b.end_minutes + AFTERCARE_DELAY &&
        now.minutes < QUIET_FROM) ||
      (b.date === yesterday && now.minutes >= QUIET_UNTIL);
    if (afterDue) {
      if (await sendOnce(b, "aftercare")) aftercare++;
    }
  }

  // Daytime only: a nudge to book shouldn't arrive at night.
  let touchups = 0;
  if (now.minutes >= TOUCHUP_FROM && now.minutes < TOUCHUP_UNTIL) {
    for (const t of touchUpsDueForEmail(now.date)) {
      if (await sendOnce(t.last, "touchup")) touchups++;
    }
  }

  return { reminders, aftercare, touchups };
}

/**
 * Claims the email in the database first, so two runs at once can't both
 * send it. If sending fails the claim is released for the next run to retry.
 */
async function sendOnce(b: Booking, kind: BookingEmailKind): Promise<boolean> {
  const claimed = db
    .prepare(
      `INSERT OR IGNORE INTO booking_emails (booking_id, kind, sent_at)
       VALUES (?, ?, ?)`,
    )
    .run(b.id, kind, Date.now());
  if (claimed.changes === 0) return false;

  const sent = await sendBookingEmail(kind, b);
  if (!sent) {
    db.prepare(`DELETE FROM booking_emails WHERE booking_id = ? AND kind = ?`).run(
      b.id,
      kind,
    );
  }
  return sent;
}
