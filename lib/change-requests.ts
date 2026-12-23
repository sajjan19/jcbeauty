import "server-only";

import {
  freeStarts,
  getBookingById,
  getBookingByReference,
  moveVisit,
  setBookingStatus,
  visitOf,
  type Booking,
} from "./bookings";
import { sendBookingEmail } from "./booking-emails";
import { db } from "./db";
import { sendEmail } from "./email";
import { getBusiness } from "./site-content";
import {
  formatDateLong,
  formatTime12,
  momentIndex,
  parseTime,
  studioNow,
} from "./time";
import { mergeVisit } from "./visits";

/**
 * A client asking, from their account, to move or cancel an appointment.
 * Nothing changes until Japman says yes: the appointment keeps its time, and
 * the new one isn't held. Services booked together move together.
 */

export type ChangeRequest = {
  id: number;
  booking_id: number;
  kind: "move" | "cancel";
  /** Where the appointment was when they asked. */
  from_date: string;
  from_start: number;
  /** The time they'd like; null when cancelling. */
  to_date: string | null;
  to_start: number | null;
  reason: string;
  /** Asked with less than 24 hours to go, so the deposit is forfeited. */
  late: number;
  status: "open" | "accepted" | "declined" | "withdrawn";
  created_at: number;
};

export type OpenRequest = { request: ChangeRequest; visit: Booking[] };

/** How much notice keeps the deposit (the cancellation policy). */
const NOTICE_HOURS = 24;

const starts = (b: Booking) => momentIndex(b.date, b.start_minutes);

function rightNow(): number {
  const now = studioNow();
  return momentIndex(now.date, now.minutes);
}

/** Whether changing it now is inside the policy's 24 hours. */
export const isLateChange = (b: Booking) =>
  starts(b) - rightNow() < NOTICE_HOURS * 60;

/** Still to come, and not cancelled. */
export const canAskToChange = (b: Booking) =>
  b.status !== "cancelled" && starts(b) > rightNow();

/**
 * The client's own upcoming visit, or null. Every request goes through this,
 * so a reference belonging to someone else is treated as not found.
 */
export function ownUpcomingVisit(reference: string, email: string): Booking[] | null {
  const booking = getBookingByReference(reference);
  if (!booking || booking.email.trim().toLowerCase() !== email.trim().toLowerCase()) {
    return null;
  }
  const visit = visitOf(booking).filter((b) => b.status !== "cancelled");
  return visit.length && canAskToChange(visit[0]) ? visit : null;
}

/** Start times this visit could move to on a day, as "HH:MM". */
export function moveSlots(visit: Booking[], date: string): string[] {
  const length = visit[visit.length - 1].end_minutes - visit[0].start_minutes;
  return freeStarts(length, date, visit.map((b) => b.id)).filter(
    // Not the time it already has.
    (slot) => date !== visit[0].date || parseTime(slot) !== visit[0].start_minutes,
  );
}

/** The request waiting on this visit, if there is one. */
export function openRequestFor(visit: Booking[]): ChangeRequest | null {
  return openRequests().find((r) => visit.some((b) => b.id === r.request.booking_id))?.request ?? null;
}

/**
 * Every request still waiting, soonest appointment first. One whose
 * appointment has since passed, been cancelled or been moved is left out:
 * Japman has already dealt with it another way.
 */
export function openRequests(): OpenRequest[] {
  const rows = db
    .prepare(`SELECT * FROM change_requests WHERE status = 'open' ORDER BY from_date, from_start`)
    .all() as ChangeRequest[];
  return rows.flatMap((request) => {
    const booking = getBookingById(request.booking_id);
    if (
      !booking ||
      !canAskToChange(booking) ||
      booking.date !== request.from_date ||
      booking.start_minutes !== request.from_start
    ) {
      return [];
    }
    return [{ request, visit: visitOf(booking) }];
  });
}

type Result = { ok: true } | { ok: false; error: string };

const GONE = "That appointment can't be changed here any more. Please message Japman.";

/** Asks to move (with a date and time) or cancel. Replaces an earlier ask. */
export async function askToChange(input: {
  reference: string;
  email: string;
  to: { date: string; time: string } | null;
  reason: string;
}): Promise<Result> {
  const visit = ownUpcomingVisit(input.reference, input.email);
  if (!visit) return { ok: false, error: GONE };
  if (input.to && !moveSlots(visit, input.to.date).includes(input.to.time)) {
    return { ok: false, error: "Sorry, that time was just taken. Please pick another." };
  }

  const first = visit[0];
  // Each one emails Japman, so not over and over.
  const recent = db
    .prepare(`SELECT COUNT(*) AS n FROM change_requests WHERE booking_id = ? AND created_at > ?`)
    .get(first.id, Date.now() - 86_400_000) as { n: number };
  if (recent.n >= 5) {
    return { ok: false, error: "You've asked a few times today. Please message Japman instead." };
  }

  const late = isLateChange(first);
  db.transaction(() => {
    closeRequests(visit);
    db.prepare(
      `INSERT INTO change_requests
         (booking_id, kind, from_date, from_start, to_date, to_start, reason, late, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      first.id,
      input.to ? "move" : "cancel",
      first.date,
      first.start_minutes,
      input.to?.date ?? null,
      input.to ? parseTime(input.to.time) : null,
      input.reason,
      late ? 1 : 0,
      Date.now(),
    );
  })();

  await tellJapman(visit, input.to, input.reason, late);
  return { ok: true };
}

/** The client changed their mind before Japman answered. */
export function withdrawRequest(reference: string, email: string): void {
  const visit = ownUpcomingVisit(reference, email);
  if (visit) closeRequests(visit);
}

function closeRequests(visit: Booking[]) {
  const close = db.prepare(
    `UPDATE change_requests SET status = 'withdrawn' WHERE booking_id = ? AND status = 'open'`,
  );
  for (const b of visit) close.run(b.id);
}

/**
 * Japman's answer. A yes moves or cancels the whole visit and tells the
 * client; a no leaves it exactly as it was and tells them that.
 */
export async function answerRequest(id: number, yes: boolean): Promise<Result> {
  const found = openRequests().find((r) => r.request.id === id);
  if (!found) return { ok: false, error: "This request has already been dealt with." };
  const { request, visit } = found;

  const settled = db.transaction((): Result => {
    if (yes && request.kind === "move") {
      const moved = moveVisit(visit, request.to_date!, request.to_start!);
      if (!moved.ok) return moved;
      // Saying yes to the new time confirms it.
      for (const b of visit) setBookingStatus(b.id, "confirmed");
    }
    if (yes && request.kind === "cancel") {
      const note = request.reason ? `On request: ${request.reason}` : "On request";
      for (const b of visit) setBookingStatus(b.id, "cancelled", note);
    }
    db.prepare(`UPDATE change_requests SET status = ? WHERE id = ?`).run(
      yes ? "accepted" : "declined",
      id,
    );
    return { ok: true };
  })();
  if (!settled.ok) return settled;

  const after = visit.map((b) => getBookingById(b.id)!);
  const kind = !yes ? "declined" : request.kind === "move" ? "confirmed" : "cancelled";
  // They may have had this kind of notification for the old time.
  db.prepare(`DELETE FROM booking_emails WHERE booking_id = ? AND kind = ?`).run(
    after[0].id,
    `push-${kind}`,
  );
  await sendBookingEmail(kind, kind === "cancelled" ? mergeVisit(after) : after[0]);
  return { ok: true };
}

/** An email to Japman, since a request can be urgent. */
async function tellJapman(
  visit: Booking[],
  to: { date: string; time: string } | null,
  reason: string,
  late: boolean,
) {
  const b = mergeVisit(visit);
  const lines = [
    `${b.client_name} would like to ${to ? "move" : "cancel"} an appointment.`,
    "",
    `Service: ${b.service_name}`,
    `Now: ${formatDateLong(b.date)} at ${formatTime12(b.start_minutes)}`,
    ...(to ? [`Asked for: ${formatDateLong(to.date)} at ${formatTime12(parseTime(to.time))}`] : []),
    ...(reason ? [`Reason: ${reason}`] : []),
    ...(late ? ["Less than 24 hours' notice."] : []),
    "",
    "Answer it here: https://jcbeautylounge.ca/admin?tab=pending",
  ];
  const text = lines.join("\n");
  try {
    const sent = await sendEmail({
      to: getBusiness().email,
      subject: `${b.client_name} would like to ${to ? "move" : "cancel"} ${b.service_name}`.replace(/\s+/g, " "),
      text,
      html: `<div style="font-family:Helvetica,Arial,sans-serif;white-space:pre-line">${text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")}</div>`,
      replyTo: b.email,
    });
    if (!sent.ok) console.error("Change request email not sent:", sent.error);
  } catch (err) {
    console.error("Change request email failed:", err);
  }
}
