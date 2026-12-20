import "server-only";

import { randomBytes, timingSafeEqual } from "node:crypto";
import { db } from "./db";
import {
  listBlockedPeriods,
  listBookings,
  type BlockedPeriod,
  type Booking,
} from "./bookings";
import { escape, fold, localStamp, toIcsStamp } from "./calendar";
import { business, scheduling } from "./content";
import { addDays, studioNow } from "./time";

/**
 * Japman's appointments as a calendar her iPhone (or Mac) subscribes to.
 *
 * The address carries a long random code, the only thing keeping her client
 * list private, so it's checked in constant time and she can swap it for a
 * new one from the admin if the link ever gets out.
 *
 * One way only: changes are made in the admin and show up on her phone the
 * next time it checks.
 */

const KEY = "calendar_feed_token";

/** The current code, made the first time it's asked for. */
export function getFeedToken(): string {
  const row = db.prepare(`SELECT value FROM settings WHERE key = ?`).get(KEY) as
    | { value: string }
    | undefined;
  if (row) return row.value;
  return rotateFeedToken();
}

/** A new code. The old link stops working straight away. */
export function rotateFeedToken(): string {
  const token = randomBytes(24).toString("base64url");
  db.prepare(
    `INSERT INTO settings (key, value) VALUES (?, ?)
     ON CONFLICT (key) DO UPDATE SET value = excluded.value`,
  ).run(KEY, token);
  return token;
}

export function isFeedToken(candidate: string): boolean {
  const real = Buffer.from(getFeedToken());
  const given = Buffer.from(candidate);
  return real.length === given.length && timingSafeEqual(real, given);
}

/** How far back the feed goes; the future is always included in full. */
const HISTORY_DAYS = 90;

export function buildFeed(adminUrl: string): string {
  const from = addDays(studioNow().date, -HISTORY_DAYS);
  const stamp = toIcsStamp(new Date());

  const bookings = listBookings({}).filter(
    (b) => b.status !== "cancelled" && b.date >= from,
  );
  const blocked = listBlockedPeriods().filter((p) => p.date >= from);

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//JC Beauty//Appointments//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escape(business.name)}`,
    `X-WR-TIMEZONE:${scheduling.timezone}`,
    // Asks the phone to check back often; it may still choose to wait.
    "REFRESH-INTERVAL;VALUE=DURATION:PT15M",
    "X-PUBLISHED-TTL:PT15M",
    ...bookings.flatMap((b) => bookingEvent(b, stamp, adminUrl)),
    ...blocked.flatMap((p) => timeOffEvent(p, stamp)),
    "END:VCALENDAR",
  ];

  return lines.map(fold).join("\r\n") + "\r\n";
}

function bookingEvent(b: Booking, stamp: string, adminUrl: string): string[] {
  const tz = scheduling.timezone;
  const pending = b.status === "pending";
  const price =
    b.discount > 0
      ? `$${b.price - b.discount} ($${b.discount} off, ${b.discount_note || "6th visit reward"})`
      : `$${b.price}`;

  const details = [
    pending ? "Waiting for you to confirm" : "Confirmed",
    `${b.service_name} · ${price}`,
    b.phone ? `Phone: ${b.phone}` : "",
    b.email ? `Email: ${b.email}` : "",
    b.first_time === 1 ? "New client" : "",
    b.client_confirmed_at !== null ? "They've said they're coming" : "",
    b.notes ? `Notes: ${b.notes}` : "",
    `Ref ${b.reference}`,
  ].filter(Boolean);

  return [
    "BEGIN:VEVENT",
    // Different from the client's own invite, so the two never collide.
    `UID:${b.reference}@jcbeauty-admin`,
    `DTSTAMP:${stamp}`,
    `DTSTART;TZID=${tz}:${localStamp(b.date, b.start_minutes)}`,
    `DTEND;TZID=${tz}:${localStamp(b.date, b.end_minutes)}`,
    `SUMMARY:${escape(`${pending ? "Request: " : ""}${b.client_name} · ${b.service_name}`)}`,
    `DESCRIPTION:${escape(details.join("\n"))}`,
    `URL:${adminUrl}`,
    `STATUS:${pending ? "TENTATIVE" : "CONFIRMED"}`,
    "END:VEVENT",
  ];
}

function timeOffEvent(p: BlockedPeriod, stamp: string): string[] {
  const tz = scheduling.timezone;
  const title = p.reason ? `Time off: ${p.reason}` : "Time off";
  const when =
    p.start_minutes === null || p.end_minutes === null
      ? [
          `DTSTART;VALUE=DATE:${p.date.replace(/-/g, "")}`,
          `DTEND;VALUE=DATE:${addDays(p.date, 1).replace(/-/g, "")}`,
        ]
      : [
          `DTSTART;TZID=${tz}:${localStamp(p.date, p.start_minutes)}`,
          `DTEND;TZID=${tz}:${localStamp(p.date, p.end_minutes)}`,
        ];
  return [
    "BEGIN:VEVENT",
    `UID:timeoff-${p.id}@jcbeauty-admin`,
    `DTSTAMP:${stamp}`,
    ...when,
    `SUMMARY:${escape(title)}`,
    "END:VEVENT",
  ];
}
