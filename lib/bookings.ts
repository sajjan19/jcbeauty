import "server-only";

import { db } from "./db";
import { dueFor } from "./paid";
import { scheduling, type Service } from "./content";
import { findService, offeredServices } from "./site-content";
import { getHours } from "./hours";
import { rewardsFor } from "./loyalty";
import { normalizePhone } from "./phone";
import { chooseDiscount } from "./promotions";
import { FRIEND_NOTE, referralFor } from "./referrals";
import {
  addDays,
  dateToIndex,
  formatTime24,
  momentIndex,
  parseTime,
  studioNow,
  weekday,
} from "./time";

export type BookingStatus = "pending" | "confirmed" | "cancelled";

export type Booking = {
  id: number;
  reference: string;
  service_slug: string;
  service_name: string;
  price: number;
  duration_minutes: number;
  date: string;
  start_minutes: number;
  end_minutes: number;
  client_name: string;
  email: string;
  phone: string;
  notes: string | null;
  first_time: number;
  status: BookingStatus;
  /** Why it was called off, when she bothered to say. */
  cancel_reason: string | null;
  /** Dollars off the price (the loyalty reward or an offer), 0 for none. */
  discount: number;
  /** The offer that gave the discount; null for the loyalty reward or none. */
  promo_id: number | null;
  /** The offer's name, for showing beside the price. */
  discount_note: string | null;
  /** When the client confirmed from their reminder email (ms), or null. */
  client_confirmed_at: number | null;
  /**
   * Services booked together, back to back, share the first one's
   * reference here. Null for a single-service booking.
   */
  visit_id: string | null;
  /** When Japman ticked that the deposit had arrived (ms), or null. */
  deposit_paid_at: number | null;
  /** What they really paid, with a tip or less a discount; null is as priced. */
  paid_total: number | null;
  /** The day she texted them to rebook after this visit, or null. */
  rebook_texted_on: string | null;
  /** The client who sent them, on a friend's first booking. */
  referred_by: number | null;
  created_at: string;
};

/** The most services one visit can hold. */
export const MAX_SERVICES_PER_VISIT = 4;

/**
 * The services a booking request names, checked: real ones, no repeats, at
 * most four. Empty if any is unknown.
 */
export function resolveServices(slugs: string[]): Service[] {
  const unique = [...new Set(slugs)].slice(0, MAX_SERVICES_PER_VISIT);
  const offered = offeredServices();
  const found = unique.map((slug) => offered.find((s) => s.slug === slug));
  return found.every(Boolean) ? (found as Service[]) : [];
}

/**
 * Every live booking in the same visit as this one, in order, including
 * itself. Just itself for a single-service booking.
 */
export function visitOf(booking: Booking): Booking[] {
  if (!booking.visit_id) return [booking];
  const rows = db
    .prepare(
      `SELECT * FROM bookings
       WHERE visit_id = ? AND (status <> 'cancelled' OR id = ?)
       ORDER BY start_minutes`,
    )
    .all(booking.visit_id, booking.id) as Booking[];
  return rows.length ? rows : [booking];
}

/**
 * Time she isn't available. `start_minutes` and `end_minutes` are null for a
 * whole day off, or set to block only part of a day.
 */
export type BlockedPeriod = {
  id: number;
  date: string;
  start_minutes: number | null;
  end_minutes: number | null;
  reason: string | null;
  created_at: string;
};

/* ── Reads ─────────────────────────────────────────────── */

/** Bookings that still occupy a slot. Cancelled ones free their time up. */
function activeBookingsOn(date: string): Booking[] {
  return db
    .prepare(
      `SELECT * FROM bookings
       WHERE date = ? AND status IN ('pending', 'confirmed')
       ORDER BY start_minutes`,
    )
    .all(date) as Booking[];
}

function blockedPeriodsOn(date: string): BlockedPeriod[] {
  return db
    .prepare(`SELECT * FROM blocked_periods WHERE date = ?`)
    .all(date) as BlockedPeriod[];
}

/** True only when the entire day is blocked out. */
export function isDateBlocked(date: string): boolean {
  return blockedPeriodsOn(date).some((p) => p.start_minutes === null);
}

/** Does [start, end) collide with any time she has blocked off that day? */
function hitsBlockedTime(date: string, start: number, end: number): boolean {
  return blockedPeriodsOn(date).some((period) => {
    if (period.start_minutes === null || period.end_minutes === null) {
      return true; // whole day
    }
    return start < period.end_minutes && period.start_minutes < end;
  });
}

export function listBlockedPeriods(fromDate?: string): BlockedPeriod[] {
  if (fromDate) {
    return db
      .prepare(
        `SELECT * FROM blocked_periods WHERE date >= ?
         ORDER BY date, COALESCE(start_minutes, -1)`,
      )
      .all(fromDate) as BlockedPeriod[];
  }
  return db
    .prepare(
      `SELECT * FROM blocked_periods ORDER BY date, COALESCE(start_minutes, -1)`,
    )
    .all() as BlockedPeriod[];
}

export function listBookings(filter: {
  from?: string;
  to?: string;
  status?: BookingStatus;
  order?: "asc" | "desc";
}): Booking[] {
  const clauses: string[] = [];
  const params: unknown[] = [];

  if (filter.from) {
    clauses.push("date >= ?");
    params.push(filter.from);
  }
  if (filter.to) {
    clauses.push("date <= ?");
    params.push(filter.to);
  }
  if (filter.status) {
    clauses.push("status = ?");
    params.push(filter.status);
  }

  const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
  const dir = filter.order === "desc" ? "DESC" : "ASC";

  return db
    .prepare(
      `SELECT * FROM bookings ${where}
       ORDER BY date ${dir}, start_minutes ${dir}`,
    )
    .all(...params) as Booking[];
}

export function getBookingById(id: number): Booking | undefined {
  return db.prepare(`SELECT * FROM bookings WHERE id = ?`).get(id) as
    | Booking
    | undefined;
}

export function getBookingByReference(reference: string): Booking | undefined {
  return db
    .prepare(`SELECT * FROM bookings WHERE reference = ?`)
    .get(reference) as Booking | undefined;
}

/* ── Availability ──────────────────────────────────────── */

/**
 * Two appointments clash if either one starts before the other has finished
 * and been cleaned up. The buffer is applied on both sides so it doesn't
 * matter which is booked first.
 */
function overlaps(
  aStart: number,
  aEnd: number,
  bStart: number,
  bEnd: number,
): boolean {
  const buffer = scheduling.bufferMinutes;
  return aStart < bEnd + buffer && bStart < aEnd + buffer;
}

/** The earliest moment a client is allowed to book, as a comparable index. */
function earliestBookableMoment(): number {
  const now = studioNow();
  return momentIndex(now.date, now.minutes + scheduling.minimumNoticeHours * 60);
}

/** The last date the calendar opens up to. */
export function lastBookableDate(): string {
  return addDays(studioNow().date, scheduling.maximumDaysAhead);
}

export function firstBookableDate(): string {
  return studioNow().date;
}

/**
 * Every start time still free for this service on this date, as "HH:MM".
 *
 * A slot is offered only if the whole appointment fits inside opening hours,
 * clears the minimum-notice cutoff, and doesn't clash with an existing booking.
 */
export function getAvailableSlots(
  serviceSlugs: string | string[],
  date: string,
): string[] {
  const chosen = resolveServices(
    Array.isArray(serviceSlugs) ? serviceSlugs : [serviceSlugs],
  );
  if (chosen.length === 0) return [];
  // Several services run back to back, so they need room for all of them.
  return freeStarts(
    chosen.reduce((sum, s) => sum + s.durationMinutes, 0),
    date,
  );
}

/**
 * Start times with room for an appointment this long, as "HH:MM".
 * `moving` is the appointment being moved, whose own time counts as free.
 */
export function freeStarts(
  duration: number,
  date: string,
  moving: number[] = [],
): string[] {
  // Outside the bookable window entirely.
  const dayIndex = dateToIndex(date);
  const todayIndex = dateToIndex(studioNow().date);
  if (dayIndex < todayIndex) return [];
  if (dayIndex > todayIndex + scheduling.maximumDaysAhead) return [];

  if (isDateBlocked(date)) return [];

  const dayHours = getHours()[weekday(date)];
  if (!dayHours) return [];

  const open = parseTime(dayHours.open);
  const close = parseTime(dayHours.close);
  const cutoff = earliestBookableMoment();
  const existing = activeBookingsOn(date).filter((b) => !moving.includes(b.id));

  const slots: string[] = [];

  for (
    let start = open;
    start + duration <= close;
    start += scheduling.slotIntervalMinutes
  ) {
    if (momentIndex(date, start) < cutoff) continue;

    const end = start + duration;
    const clashes = existing.some((b) =>
      overlaps(start, end, b.start_minutes, b.end_minutes),
    );
    if (clashes) continue;

    // Part of this day may be blocked off even when the day itself is open.
    if (hitsBlockedTime(date, start, end)) continue;

    slots.push(formatTime24(start));
  }

  return slots;
}

/**
 * Which dates in a given month can still take this service.
 * Powers the calendar's enabled/disabled days in one round trip.
 */
export function getMonthAvailability(
  serviceSlugs: string | string[],
  year: number,
  month: number, // 1–12
): Record<string, boolean> {
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const result: Record<string, boolean> = {};

  for (let day = 1; day <= daysInMonth; day++) {
    const date = `${year}-${String(month).padStart(2, "0")}-${String(
      day,
    ).padStart(2, "0")}`;
    result[date] = getAvailableSlots(serviceSlugs, date).length > 0;
  }

  return result;
}

/* ── Writes ────────────────────────────────────────────── */

function generateReference(): string {
  // Unambiguous alphabet — no O/0, I/1 — so it survives being read aloud.
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 6; i++) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `JC-${out}`;
}

export type CreateBookingInput = {
  /** One service, or several to be done back to back in one visit. */
  serviceSlugs: string[];
  date: string;
  time: string; // "HH:MM"
  name: string;
  email: string;
  phone: string;
  notes?: string;
  firstTime: boolean;
  /** The code from a friend's link, if they came through one. */
  friendCode?: string;
  /**
   * True when they're signed in as this email. Otherwise anyone could have
   * typed it, so nothing on that client's file is changed.
   */
  verified: boolean;
};

export type CreateBookingResult =
  | { ok: true; booking: Booking }
  | { ok: false; error: string };

export type CreateVisitResult =
  | { ok: true; booking: Booking; bookings: Booking[] }
  | { ok: false; error: string };

/**
 * Insert a booking, re-checking availability inside the transaction.
 *
 * The slot list a client sees can go stale between loading the page and
 * pressing confirm, so the decisive check happens here — not in the UI.
 */
export function createBooking(input: CreateBookingInput): CreateVisitResult {
  const chosen = resolveServices(input.serviceSlugs);
  if (chosen.length === 0) {
    return { ok: false, error: "That service isn't available." };
  }

  const start = parseTime(input.time);
  if (Number.isNaN(start)) {
    return { ok: false, error: "That start time isn't valid." };
  }
  // The whole visit, first service to last, is checked as one block.
  const end =
    start + chosen.reduce((sum, s) => sum + s.durationMinutes, 0);

  const transaction = db.transaction((): CreateVisitResult => {
    if (hitsBlockedTime(input.date, start, end)) {
      return { ok: false, error: "That time is no longer available." };
    }

    const dayHours = getHours()[weekday(input.date)];
    if (!dayHours) {
      return { ok: false, error: "The studio is closed that day." };
    }
    if (start < parseTime(dayHours.open) || end > parseTime(dayHours.close)) {
      return { ok: false, error: "That time is outside opening hours." };
    }
    if (momentIndex(input.date, start) < earliestBookableMoment()) {
      return {
        ok: false,
        error: `Appointments need at least ${scheduling.minimumNoticeHours} hours' notice.`,
      };
    }
    if (
      dateToIndex(input.date) >
      dateToIndex(studioNow().date) + scheduling.maximumDaysAhead
    ) {
      return { ok: false, error: "That date is too far ahead to book yet." };
    }

    const clash = activeBookingsOn(input.date).some((b) =>
      overlaps(start, end, b.start_minutes, b.end_minutes),
    );
    if (clash) {
      return {
        ok: false,
        error: "Sorry, that time was just taken. Please pick another.",
      };
    }

    const insert = db.prepare(
      `INSERT INTO bookings (
         reference, service_slug, service_name, price, duration_minutes,
         date, start_minutes, end_minutes,
         client_name, email, phone, notes, first_time, status, created_at,
         discount, promo_id, discount_note, visit_id,
         discount_kind, referred_by, referral_amount
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?)`,
    );

    // Checked before anything is added: it's only for a first booking.
    let friend = input.friendCode
      ? referralFor(input.friendCode, input.email, input.phone)
      : null;

    // One row per service, back to back. Each is its own appointment on her
    // calendar and its own visit on the loyalty card; together they share
    // the first one's reference as the visit.
    const bookings: Booking[] = [];
    let visitId: string | null = null;
    let at = start;
    for (const service of chosen) {
      // Retry on the astronomically unlikely reference collision.
      let reference = generateReference();
      for (let i = 0; i < 5 && getBookingByReference(reference); i++) {
        reference = generateReference();
      }
      if (chosen.length > 1 && !visitId) visitId = reference;

      // Their reward, a friend's discount or an offer, whichever is more.
      // Worked out inside the transaction, so two quick bookings can't both
      // claim the same reward; once the first service takes it, the rest
      // can't.
      const off = chooseDiscount(
        [
          ...rewardsFor(input.email),
          ...(friend
            ? [{ amount: friend.amount, kind: "friend" as const, note: FRIEND_NOTE }]
            : []),
        ],
        service.slug,
        input.date,
        service.price,
      );

      const info = insert.run(
        reference,
        service.slug,
        service.name,
        service.price,
        service.durationMinutes,
        input.date,
        at,
        at + service.durationMinutes,
        input.name,
        input.email,
        input.phone,
        input.notes?.trim() || null,
        input.firstTime ? 1 : 0,
        new Date().toISOString(),
        off.discount,
        off.promoId,
        off.note,
        visitId,
        off.kind,
        // Kept even if an offer beat it, so their friend is still thanked.
        friend?.sender ?? null,
        friend?.amount ?? null,
      );
      friend = null;
      bookings.push(
        db
          .prepare(`SELECT * FROM bookings WHERE id = ?`)
          .get(info.lastInsertRowid) as Booking,
      );
      at += service.durationMinutes;
    }

    rememberClient(input.name, input.email, input.phone, input.verified);

    return { ok: true, booking: bookings[0], bookings };
  });

  return transaction();
}

/**
 * Add a booking from the admin side.
 *
 * Deliberately looser than the client flow: no minimum notice, no
 * how-far-ahead limit and no opening-hours check, because she needs to be
 * able to record an appointment she agreed in person or squeeze one in
 * outside her usual times. Double-booking is still refused.
 */
export function createBookingAsAdmin(input: {
  serviceSlug: string;
  date: string;
  time: string;
  name: string;
  email: string;
  phone: string;
  notes?: string;
  status?: BookingStatus;
}): CreateBookingResult {
  const service = findService(input.serviceSlug);
  if (!service) return { ok: false, error: "That service isn't available." };

  const start = parseTime(input.time);
  if (Number.isNaN(start)) {
    return { ok: false, error: "That start time isn't valid." };
  }
  const end = start + service.durationMinutes;

  const transaction = db.transaction((): CreateBookingResult => {
    const clash = activeBookingsOn(input.date).some((b) =>
      overlaps(start, end, b.start_minutes, b.end_minutes),
    );
    if (clash) {
      return {
        ok: false,
        error: "That overlaps an appointment already in the book.",
      };
    }

    let reference = generateReference();
    for (let i = 0; i < 5 && getBookingByReference(reference); i++) {
      reference = generateReference();
    }

    const off = chooseDiscount(
      rewardsFor(input.email),
      service.slug,
      input.date,
      service.price,
    );

    const info = db
      .prepare(
        `INSERT INTO bookings (
           reference, service_slug, service_name, price, duration_minutes,
           date, start_minutes, end_minutes,
           client_name, email, phone, notes, first_time, status, created_at,
           discount, promo_id, discount_note, discount_kind
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        reference,
        service.slug,
        service.name,
        service.price,
        service.durationMinutes,
        input.date,
        start,
        end,
        input.name,
        input.email,
        input.phone,
        input.notes?.trim() || null,
        input.status ?? "confirmed",
        new Date().toISOString(),
        // Her own bookings earn and use the reward and offers too, so a
        // client who books in person isn't left out.
        off.discount,
        off.promoId,
        off.note,
        off.kind,
      );

    rememberClient(input.name, input.email, input.phone, true);

    return {
      ok: true,
      booking: db
        .prepare(`SELECT * FROM bookings WHERE id = ?`)
        .get(info.lastInsertRowid) as Booking,
    };
  });

  return transaction();
}

/**
 * Edits an existing appointment: when it starts, how long it runs, what it
 * costs and the note against it. Keeps its service, and refuses a change
 * that would collide with something else already booked.
 */
export function updateBooking(
  id: number,
  date: string,
  time: string,
  durationMinutes: number,
  price: number,
  notes: string | null,
): { ok: true } | { ok: false; error: string } {
  const booking = db.prepare(`SELECT * FROM bookings WHERE id = ?`).get(id) as
    | Booking
    | undefined;
  if (!booking) return { ok: false, error: "That appointment no longer exists." };

  const start = parseTime(time);
  if (Number.isNaN(start)) {
    return { ok: false, error: "That start time isn't valid." };
  }
  const end = start + durationMinutes;

  const transaction = db.transaction(
    (): { ok: true } | { ok: false; error: string } => {
      const clash = activeBookingsOn(date).some((b) => {
        if (b.id === id) return false;
        // Services in the same visit sit back to back with no clean-up gap.
        if (booking.visit_id && b.visit_id === booking.visit_id) {
          return start < b.end_minutes && b.start_minutes < end;
        }
        return overlaps(start, end, b.start_minutes, b.end_minutes);
      });
      if (clash) {
        return { ok: false, error: "That overlaps another appointment." };
      }

      db.prepare(
        `UPDATE bookings
         SET date = ?, start_minutes = ?, end_minutes = ?,
             duration_minutes = ?, price = ?, notes = ?
         WHERE id = ?`,
      ).run(date, start, end, durationMinutes, price, notes, id);
      if (date !== booking.date) forgetOldDay(id);

      return { ok: true };
    },
  );

  return transaction();
}

/**
 * Changes an appointment's status. A cancellation can carry a reason, which
 * is cleared again if the appointment is reinstated — keeping a stale "they
 * were ill" on a live booking would be worse than having nothing.
 */
/**
 * Moves an appointment to a new day and time, keeping everything else as it
 * was. Used by dragging on the calendar, where only the when changes.
 */
export function moveBooking(
  id: number,
  date: string,
  time: string,
): { ok: true } | { ok: false; error: string } {
  const booking = db.prepare(`SELECT * FROM bookings WHERE id = ?`).get(id) as
    | Booking
    | undefined;

  if (!booking) return { ok: false, error: "That appointment no longer exists." };

  return updateBooking(
    id,
    date,
    time,
    booking.duration_minutes,
    booking.price,
    booking.notes,
  );
}

/**
 * After an appointment changes day: the reminder goes out again for the new
 * one, and a "yes, I'll be there" for the old one no longer counts.
 */
function forgetOldDay(id: number): void {
  db.prepare(
    `DELETE FROM booking_emails WHERE booking_id = ? AND kind IN ('reminder', 'push-reminder')`,
  ).run(id);
  db.prepare(`UPDATE bookings SET client_confirmed_at = NULL WHERE id = ?`).run(id);
}

/**
 * Moves every service in a visit together, keeping them back to back. Like
 * Japman's own changes it isn't held to opening hours, but it can't clash.
 */
export function moveVisit(
  visit: Booking[],
  date: string,
  start: number,
): { ok: true } | { ok: false; error: string } {
  const ids = visit.map((b) => b.id);
  const from = visit[0].start_minutes;
  const end = start + visit[visit.length - 1].end_minutes - from;
  return db.transaction((): { ok: true } | { ok: false; error: string } => {
    const taken =
      hitsBlockedTime(date, start, end) ||
      activeBookingsOn(date).some(
        (b) => !ids.includes(b.id) && overlaps(start, end, b.start_minutes, b.end_minutes),
      );
    if (taken) {
      return {
        ok: false,
        error: "That time has been taken since they asked. Message them to find another.",
      };
    }
    const move = db.prepare(
      `UPDATE bookings SET date = ?, start_minutes = ?, end_minutes = ? WHERE id = ?`,
    );
    for (const b of visit) {
      move.run(date, start + b.start_minutes - from, start + b.end_minutes - from, b.id);
      forgetOldDay(b.id);
    }
    return { ok: true };
  })();
}

/**
 * Records what a client really paid. Null, or the price itself, puts it back
 * to as priced. Only once a confirmed appointment has started.
 */
export function setPaidTotal(id: number, total: number | null): boolean {
  const booking = getBookingById(id);
  const now = studioNow();
  if (
    !booking ||
    booking.status !== "confirmed" ||
    booking.date > now.date ||
    (booking.date === now.date && booking.start_minutes > now.minutes)
  ) {
    return false;
  }
  db.prepare(`UPDATE bookings SET paid_total = ? WHERE id = ?`).run(
    total === dueFor(booking) ? null : total,
    id,
  );
  return true;
}

/** Marks that they've been texted to rebook, or takes the mark off. */
export function setRebookTexted(id: number, texted: boolean): boolean {
  return (
    db
      .prepare(`UPDATE bookings SET rebook_texted_on = ? WHERE id = ? AND status = 'confirmed'`)
      .run(texted ? studioNow().date : null, id).changes > 0
  );
}

export function setBookingStatus(
  id: number,
  status: BookingStatus,
  cancelReason?: string | null,
): void {
  if (status === "cancelled") {
    db.prepare(
      `UPDATE bookings SET status = ?, cancel_reason = ? WHERE id = ?`,
    ).run(status, cancelReason?.trim() || null, id);
    return;
  }

  db.prepare(
    `UPDATE bookings SET status = ?, cancel_reason = NULL WHERE id = ?`,
  ).run(status, id);
}

/** Pass start/end as null to block the whole day. */
export function blockPeriod(
  date: string,
  start: number | null,
  end: number | null,
  reason: string | null,
): void {
  db.prepare(
    `INSERT INTO blocked_periods (date, start_minutes, end_minutes, reason, created_at)
     VALUES (?, ?, ?, ?, ?)`,
  ).run(date, start, end, reason, new Date().toISOString());
}

/**
 * Blocks every day from `fromDate` to `toDate` inclusive, for holidays and
 * the like. One row per day, so any single day can be freed again on its own.
 */
export function blockPeriodRange(
  fromDate: string,
  toDate: string,
  start: number | null,
  end: number | null,
  reason: string | null,
): { ok: true; days: number } | { ok: false; error: string } {
  const span = dateToIndex(toDate) - dateToIndex(fromDate);

  if (span < 0) return { ok: false, error: "The end date is before the start." };
  // A mistyped year shouldn't quietly write thousands of rows.
  if (span > 365) return { ok: false, error: "That range is over a year long." };

  const insert = db.prepare(
    `INSERT INTO blocked_periods (date, start_minutes, end_minutes, reason, created_at)
     VALUES (?, ?, ?, ?, ?)`,
  );

  const transaction = db.transaction(() => {
    const now = new Date().toISOString();
    for (let i = 0; i <= span; i++) {
      insert.run(addDays(fromDate, i), start, end, reason, now);
    }
  });

  transaction();
  return { ok: true, days: span + 1 };
}

/**
 * Corrects one blocked period. Ranges are stored a row per day, so this
 * changes the single day it was called on, not the whole holiday.
 */
export function updateBlockedPeriod(
  id: number,
  date: string,
  start: number | null,
  end: number | null,
  reason: string | null,
): { ok: true } | { ok: false; error: string } {
  const exists = db
    .prepare(`SELECT id FROM blocked_periods WHERE id = ?`)
    .get(id);
  if (!exists) return { ok: false, error: "That time off no longer exists." };

  db.prepare(
    `UPDATE blocked_periods
     SET date = ?, start_minutes = ?, end_minutes = ?, reason = ?
     WHERE id = ?`,
  ).run(date, start, end, reason, id);

  return { ok: true };
}

/**
 * A run of consecutive days blocked the same way, shown as one line. A
 * holiday is stored a day at a time, which is right for the calendar but
 * reads as noise in a list.
 */
export type BlockedGroup = {
  ids: number[];
  from: string;
  to: string;
  start_minutes: number | null;
  end_minutes: number | null;
  reason: string | null;
};

export function groupBlockedPeriods(periods: BlockedPeriod[]): BlockedGroup[] {
  const sorted = [...periods].sort(
    (a, b) =>
      a.date.localeCompare(b.date) ||
      (a.start_minutes ?? -1) - (b.start_minutes ?? -1),
  );

  const groups: BlockedGroup[] = [];

  for (const period of sorted) {
    const last = groups[groups.length - 1];
    // Only merge the next day along, blocked over the same hours for the
    // same reason. Two rows on one date never merge, since the day after
    // `last.to` can't be `last.to` itself.
    const continues =
      last &&
      last.start_minutes === period.start_minutes &&
      last.end_minutes === period.end_minutes &&
      (last.reason ?? "") === (period.reason ?? "") &&
      addDays(last.to, 1) === period.date;

    if (continues) {
      last.ids.push(period.id);
      last.to = period.date;
    } else {
      groups.push({
        ids: [period.id],
        from: period.date,
        to: period.date,
        start_minutes: period.start_minutes,
        end_minutes: period.end_minutes,
        reason: period.reason,
      });
    }
  }

  return groups;
}

/** Frees a whole run of blocked days at once. */
export function unblockPeriods(ids: number[]): void {
  const remove = db.prepare(`DELETE FROM blocked_periods WHERE id = ?`);
  const transaction = db.transaction(() => {
    for (const id of ids) remove.run(id);
  });
  transaction();
}

/**
 * Rewrites a run of blocked days: the old rows go and the new span is
 * written in their place, so a holiday can be moved or shortened as a whole.
 */
export function replaceBlockedGroup(
  ids: number[],
  fromDate: string,
  toDate: string,
  start: number | null,
  end: number | null,
  reason: string | null,
): { ok: true; days: number } | { ok: false; error: string } {
  const span = dateToIndex(toDate) - dateToIndex(fromDate);
  if (span < 0) return { ok: false, error: "The end date is before the start." };
  if (span > 365) return { ok: false, error: "That range is over a year long." };

  const remove = db.prepare(`DELETE FROM blocked_periods WHERE id = ?`);
  const insert = db.prepare(
    `INSERT INTO blocked_periods (date, start_minutes, end_minutes, reason, created_at)
     VALUES (?, ?, ?, ?, ?)`,
  );

  const transaction = db.transaction(() => {
    for (const id of ids) remove.run(id);
    const now = new Date().toISOString();
    for (let i = 0; i <= span; i++) {
      insert.run(addDays(fromDate, i), start, end, reason, now);
    }
  });

  transaction();
  return { ok: true, days: span + 1 };
}

export function unblockPeriod(id: number): void {
  db.prepare(`DELETE FROM blocked_periods WHERE id = ?`).run(id);
}

/**
 * Everyone who has ever booked, one row per person.
 *
 * Grouped by email, since that's the field a client is least likely to vary
 * between visits. Someone who books under two different emails shows up twice.
 */
export type Client = {
  id: number;
  name: string;
  email: string;
  phone: string;
  notes: string | null;
  /** Every appointment ever, past and future. */
  bookings: number;
  /** Appointments that have actually happened: past and not cancelled. */
  visits: number;
  upcoming: number;
  /** Null until they've actually booked something. */
  firstVisit: string | null;
  lastVisit: string | null;
  /**
   * Total of appointments that have already happened. Excludes upcoming
   * ones, which haven't been paid for yet.
   */
  spent: number;
  /** When their photo was last changed (ms), or null for none. */
  photo: number | null;
  /** When they were added to the contact book. */
  created_at: string;
};

/** The address book, with each person's booking history joined on. */
export function listClients(): Client[] {
  const now = studioNow();
  return db
    .prepare(
      `SELECT
         c.id, c.name, c.email, c.phone, c.notes, c.created_at,
         COALESCE(b.bookings, 0) AS bookings,
         COALESCE(b.visits, 0)   AS visits,
         COALESCE(b.upcoming, 0) AS upcoming,
         b.firstVisit, b.lastVisit,
         COALESCE(b.spent, 0) AS spent,
         p.updated_at AS photo
       FROM clients c
       LEFT JOIN client_photos p ON p.client_id = c.id
       LEFT JOIN (
         SELECT LOWER(email) AS key,
                COUNT(*)  AS bookings,
                MIN(date) AS firstVisit,
                MAX(date) AS lastVisit,
                SUM(CASE WHEN date < ? AND status != 'cancelled'
                         THEN 1 ELSE 0 END) AS visits,
                SUM(CASE WHEN status = 'confirmed'
                              AND (date < ? OR (date = ? AND end_minutes <= ?))
                         THEN COALESCE(paid_total, MAX(0, price - discount))
                         ELSE 0 END) AS spent,
                SUM(CASE WHEN date >= ? AND status IN ('pending','confirmed')
                         THEN 1 ELSE 0 END) AS upcoming
         FROM bookings
         GROUP BY LOWER(email)
       ) b ON b.key = LOWER(c.email)
       ORDER BY c.name COLLATE NOCASE`,
    )
    .all(now.date, now.date, now.date, now.minutes, now.date) as Client[];
}

/**
 * One contact with their stats. Filtered from the full list rather than
 * given its own query: a single studio's address book is small enough that
 * the extra SQL isn't worth maintaining.
 */
export type KnownContact = {
  id: number;
  name: string;
  email: string;
  phone: string;
};

/**
 * A client in her address book by email or by their whole phone number.
 * Bookings add people to the address book, so this covers anyone who has
 * booked online as well as anyone she added herself.
 */
export function findClientByContact(value: string): KnownContact | null {
  const trimmed = value.trim();
  if (trimmed.length < 5) return null;

  if (trimmed.includes("@")) {
    const byEmail = db
      .prepare(
        `SELECT id, name, email, phone FROM clients
         WHERE LOWER(email) = LOWER(?) AND email <> '' LIMIT 1`,
      )
      .get(trimmed) as KnownContact | undefined;
    return byEmail ?? null;
  }

  // A phone number only counts if they typed the whole thing.
  const phone = normalizePhone(trimmed);
  if (phone.length < 10) return null;
  const rows = db
    .prepare(`SELECT id, name, email, phone FROM clients WHERE phone <> '' ORDER BY id`)
    .all() as KnownContact[];
  return rows.find((r) => normalizePhone(r.phone) === phone) ?? null;
}

export function getClient(id: number): Client | undefined {
  return listClients().find((c) => c.id === id);
}

/** Every appointment this person has had, newest first. */
export function listBookingsForClient(email: string): Booking[] {
  if (!email) return [];
  return db
    .prepare(
      `SELECT * FROM bookings
       WHERE LOWER(email) = LOWER(?)
       ORDER BY date DESC, start_minutes DESC`,
    )
    .all(email) as Booking[];
}

/**
 * Edits a contact's details.
 *
 * Appointments are linked to a contact by email, so changing one would cut
 * them off from their own history. Their bookings are updated in the same
 * transaction to keep the two in step.
 */
/**
 * Notes on their own, for the quick save after an appointment. Separate from
 * updateClient so saving notes can't disturb the name, email or phone, and
 * so it never touches the bookings those fields are mirrored onto.
 */
export function updateClientNotes(
  id: number,
  notes: string | null,
): { ok: true } | { ok: false; error: string } {
  const result = db
    .prepare(`UPDATE clients SET notes = ? WHERE id = ?`)
    .run(notes, id);

  if (result.changes === 0) {
    return { ok: false, error: "That contact no longer exists." };
  }

  return { ok: true };
}

export function updateClient(
  id: number,
  name: string,
  email: string,
  phone: string,
  notes: string | null,
): { ok: true } | { ok: false; error: string } {
  const existing = db
    .prepare(`SELECT email FROM clients WHERE id = ?`)
    .get(id) as { email: string } | undefined;

  if (!existing) return { ok: false, error: "That contact no longer exists." };

  if (email) {
    const clash = db
      .prepare(
        `SELECT 1 FROM clients WHERE LOWER(email) = LOWER(?) AND id != ?`,
      )
      .get(email, id);
    if (clash) {
      return { ok: false, error: "Another contact already uses that email." };
    }
  }

  const transaction = db.transaction((): { ok: true } => {
    if (existing.email) {
      db.prepare(
        `UPDATE bookings SET client_name = ?, email = ?, phone = ?
         WHERE LOWER(email) = LOWER(?)`,
      ).run(name, email, phone, existing.email);
    }

    db.prepare(
      `UPDATE clients SET name = ?, email = ?, phone = ?, notes = ?
       WHERE id = ?`,
    ).run(name, email, phone, notes, id);

    return { ok: true };
  });

  return transaction();
}

export function createClient(
  name: string,
  email: string,
  phone: string,
  notes: string | null,
): { ok: true } | { ok: false; error: string } {
  if (email) {
    const existing = db
      .prepare(`SELECT 1 FROM clients WHERE LOWER(email) = LOWER(?)`)
      .get(email);
    if (existing) {
      return { ok: false, error: "Someone with that email is already saved." };
    }
  }

  db.prepare(
    `INSERT INTO clients (name, email, phone, notes, created_at)
     VALUES (?, ?, ?, ?, ?)`,
  ).run(name, email, phone, notes, new Date().toISOString());

  return { ok: true };
}

/** Removes the contact only. Their past bookings are left untouched. */
/* ── Contact photos ───────────────────────────────────── */

/** The largest photo accepted, after it's been shrunk on her phone. */
export const MAX_PHOTO_BYTES = 300_000;

export function setClientPhoto(clientId: number, jpeg: Buffer): void {
  db.prepare(
    `INSERT INTO client_photos (client_id, data, updated_at) VALUES (?, ?, ?)
     ON CONFLICT (client_id) DO UPDATE SET
       data = excluded.data, updated_at = excluded.updated_at`,
  ).run(clientId, jpeg, Date.now());
}

export function removeClientPhoto(clientId: number): void {
  db.prepare(`DELETE FROM client_photos WHERE client_id = ?`).run(clientId);
}

export function getClientPhoto(
  clientId: number,
): { data: Buffer; updated_at: number } | undefined {
  return db
    .prepare(`SELECT data, updated_at FROM client_photos WHERE client_id = ?`)
    .get(clientId) as { data: Buffer; updated_at: number } | undefined;
}

/** The address of a contact's photo; the time makes a new one show at once. */
export function clientPhotoUrl(clientId: number, updatedAt: number): string {
  return `/api/admin/contact-photo/${clientId}?v=${updatedAt}`;
}

export function deleteClient(id: number): void {
  db.prepare(`DELETE FROM clients WHERE id = ?`).run(id);
}

/**
 * Keeps the address book in step with bookings, so anyone who books through
 * the website turns up in Contacts without her adding them by hand.
 *
 * Someone already on file is only updated when it's really them. A phone
 * number can be signed in with, so letting anyone who types a client's email
 * change it would let them into that client's account.
 */
function rememberClient(
  name: string,
  email: string,
  phone: string,
  verified: boolean,
): void {
  if (!email) return;
  if (!verified) {
    db.prepare(
      `INSERT INTO clients (name, email, phone, created_at) VALUES (?, ?, ?, ?)
       ON CONFLICT (LOWER(email)) WHERE email <> '' DO NOTHING`,
    ).run(name, email, phone, new Date().toISOString());
    return;
  }
  db.prepare(
    `INSERT INTO clients (name, email, phone, created_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT (LOWER(email)) WHERE email <> ''
     DO UPDATE SET name = excluded.name, phone = excluded.phone`,
  ).run(name, email, phone, new Date().toISOString());
}

/** Counts for the admin dashboard header. */
export function getStats(): {
  pending: number;
  upcoming: number;
  thisWeek: number;
} {
  const today = studioNow().date;
  const weekEnd = addDays(today, 7);

  const pending = (
    db
      .prepare(
        `SELECT COUNT(*) AS n FROM bookings WHERE status = 'pending' AND date >= ?`,
      )
      .get(today) as { n: number }
  ).n;

  const upcoming = (
    db
      .prepare(
        `SELECT COUNT(*) AS n FROM bookings
         WHERE date >= ? AND status IN ('pending','confirmed')`,
      )
      .get(today) as { n: number }
  ).n;

  const thisWeek = (
    db
      .prepare(
        `SELECT COUNT(*) AS n FROM bookings
         WHERE date >= ? AND date <= ? AND status IN ('pending','confirmed')`,
      )
      .get(today, weekEnd) as { n: number }
  ).n;

  return { pending, upcoming, thisWeek };
}

/** What a discount was for: the offer's name, or the 6th-visit reward. */
export function discountLabel(b: Pick<Booking, "discount_note">): string {
  return b.discount_note || "6th visit reward";
}
