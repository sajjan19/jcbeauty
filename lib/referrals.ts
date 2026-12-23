import "server-only";

import crypto from "node:crypto";
import { db } from "./db";
import { normalizePhone } from "./phone";
import type { Reward } from "./offer-math";
import { readSetting, writeSetting } from "./settings";
import { studioNow } from "./time";

/**
 * Refer a friend. Off until Japman picks an amount in the admin (Offers).
 *
 * - Each client has a link. A friend who has never booked before gets the
 *   amount off their first visit.
 * - Once that visit has happened, the client who sent them gets the same
 *   off their own next one.
 *
 * Like the loyalty card, what someone is owed is worked out from the
 * bookings each time, so cancelling a visit takes its reward back with it.
 * The amount is kept on the friend's booking, so a later change (or turning
 * this off) doesn't alter what was already promised.
 */

const KEY = "referral_amount";
export const MAX_REFERRAL = 100;

/** Dollars off for each of them; 0 when it's off. */
export const referralAmount = () => readSetting<number>(KEY) ?? 0;
export const saveReferralAmount = (amount: number) => writeSetting(KEY, amount);

/** This client's own code, made the first time it's needed. */
export function referralCodeFor(clientId: number): string {
  const row = db.prepare(`SELECT referral_code AS code FROM clients WHERE id = ?`).get(clientId) as
    | { code: string | null }
    | undefined;
  if (row?.code) return row.code;
  // Long enough that one can't be guessed.
  const code = crypto.randomBytes(6).toString("hex");
  db.prepare(`UPDATE clients SET referral_code = ? WHERE id = ?`).run(code, clientId);
  return code;
}

type Sender = { id: number; email: string; phone: string };

export function senderOf(code: string): Sender | null {
  if (!/^[0-9a-f]{12}$/.test(code)) return null;
  return (
    (db.prepare(`SELECT id, email, phone FROM clients WHERE referral_code = ?`).get(code) as
      | Sender
      | undefined) ?? null
  );
}

/**
 * Who sent this person, if the discount applies: a real code, someone other
 * than themselves, and no booking of theirs before (by email or phone).
 */
export function referralFor(
  code: string,
  email: string,
  phone: string,
): { sender: number; amount: number } | null {
  const amount = referralAmount();
  const sender = amount > 0 ? senderOf(code) : null;
  if (!sender) return null;

  const mine = email.trim().toLowerCase();
  const number = normalizePhone(phone);
  if (sender.email.trim().toLowerCase() === mine) return null;
  if (number.length >= 10 && normalizePhone(sender.phone) === number) return null;

  const before = db
    .prepare(`SELECT email, phone FROM bookings WHERE status <> 'cancelled'`)
    .all() as { email: string; phone: string }[];
  const known = before.some(
    (b) =>
      b.email.trim().toLowerCase() === mine ||
      (number.length >= 10 && normalizePhone(b.phone) === number),
  );
  return known ? null : { sender: sender.id, amount };
}

export const FRIEND_NOTE = "Sent by a friend";
export const THANKS_NOTE = "Thank you for sending a friend";

/** Thank-yous this client has earned and not used yet, one per friend. */
export function thankYousFor(email: string, today = studioNow().date): Reward[] {
  const client = db
    .prepare(`SELECT id FROM clients WHERE LOWER(email) = LOWER(?) AND email <> ''`)
    .get(email.trim()) as { id: number } | undefined;
  if (!client) return [];
  const earned = db
    .prepare(
      `SELECT referral_amount AS amount FROM bookings
       WHERE referred_by = ? AND status = 'confirmed' AND date < ? ORDER BY date, id`,
    )
    .all(client.id, today) as { amount: number }[];
  const used = db
    .prepare(
      `SELECT COUNT(*) AS n FROM bookings
       WHERE LOWER(email) = LOWER(?) AND discount_kind = 'thanks' AND status <> 'cancelled'`,
    )
    .get(email.trim()) as { n: number };
  return earned.slice(used.n).map((e) => ({
    amount: e.amount,
    kind: "thanks" as const,
    note: THANKS_NOTE,
  }));
}

/** For Japman: friends sent, and how many have been in. */
export function referralCounts(): { booked: number; visited: number } {
  return db
    .prepare(
      `SELECT COUNT(*) AS booked,
              COALESCE(SUM(status = 'confirmed' AND date < ?), 0) AS visited
       FROM bookings WHERE referred_by IS NOT NULL AND status <> 'cancelled'`,
    )
    .get(studioNow().date) as { booked: number; visited: number };
}
