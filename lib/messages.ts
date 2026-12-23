import "server-only";

import type { Booking } from "./bookings";
import { db } from "./db";
import { MESSAGES, type MessageKind, type Wording } from "./message-wording";
import { readSetting, writeSetting } from "./settings";
import { formatDateLong, formatDuration, formatTime12 } from "./time";

/* ── Wording ───────────────────────────────────────────── */

const KEY = "message_wording";
type Saved = Partial<Record<MessageKind, Wording>>;

export function wordingFor(kind: MessageKind): Wording {
  return (
    readSetting<Saved>(KEY)?.[kind] ??
    MESSAGES.find((m) => m.kind === kind)!.original
  );
}

/** Null goes back to the original words. */
export function saveWording(kind: MessageKind, wording: Wording | null): void {
  const saved = readSetting<Saved>(KEY) ?? {};
  if (wording) saved[kind] = wording;
  else delete saved[kind];
  writeSetting(KEY, saved);
}

/** An appointment's details, for filling into the words. */
export function fillsFor(b: Booking): Record<string, string> {
  return {
    name: b.client_name.trim().split(" ")[0] || "there",
    service: b.service_name,
    date: formatDateLong(b.date),
    time: formatTime12(b.start_minutes),
    length: formatDuration(b.duration_minutes),
    price: `$${Math.max(0, b.price - b.discount)}`,
  };
}

/* ── What's gone out ───────────────────────────────────── */

export type SentMessage = {
  id: number;
  channel: "email" | "notification";
  kind: MessageKind;
  /** Why it didn't go, or null when it was sent. */
  error: string | null;
  sent_at: number;
  client_name: string | null;
  service_name: string | null;
};

/**
 * Notes a message in the log. Automatic emails that fail are tried again
 * every ten minutes, so a repeat failure updates its line.
 */
export function logMessage(
  bookingId: number,
  channel: SentMessage["channel"],
  kind: MessageKind,
  error: string | null,
): void {
  try {
    const last = db
      .prepare(
        `SELECT id, error FROM message_log
         WHERE booking_id = ? AND channel = ? AND kind = ? ORDER BY id DESC LIMIT 1`,
      )
      .get(bookingId, channel, kind) as
      | { id: number; error: string | null }
      | undefined;
    if (last?.error) {
      db.prepare(`UPDATE message_log SET error = ?, sent_at = ? WHERE id = ?`).run(
        error,
        Date.now(),
        last.id,
      );
      return;
    }
    db.prepare(
      `INSERT INTO message_log (booking_id, channel, kind, error, sent_at)
       VALUES (?, ?, ?, ?, ?)`,
    ).run(bookingId, channel, kind, error, Date.now());
  } catch (err) {
    console.error("Couldn't log a message:", err);
  }
}

export function recentMessages(limit: number): SentMessage[] {
  return db
    .prepare(
      `SELECT m.id, m.channel, m.kind, m.error, m.sent_at, b.client_name, b.service_name
       FROM message_log m LEFT JOIN bookings b ON b.id = m.booking_id
       ORDER BY m.sent_at DESC, m.id DESC LIMIT ?`,
    )
    .all(limit) as SentMessage[];
}
