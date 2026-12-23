import "server-only";

import { db } from "./db";
import { services } from "./content";
import {
  bestReward,
  offerAmount,
  offerValue,
  type ClientOffer,
  type Reward,
} from "./offer-math";
import { dateToIndex, indexToDate } from "./time";

/**
 * Offers Japman runs from the admin, e.g. "$5 off lash lifts in January".
 *
 * - An offer is dollars or a percentage off, on chosen services (or all),
 *   for appointments between two dates (inclusive).
 * - It comes off automatically when a matching appointment is booked.
 * - Offers don't stack with each other or with the loyalty reward: a
 *   booking gets whichever single discount is biggest. If an offer wins,
 *   the loyalty reward is kept for next time, and the visit still earns
 *   its stamp.
 *
 * The booking stores the dollars off (discount), which offer it was
 * (promo_id) and what it was called (discount_note), so it still reads
 * right after the offer has been deleted.
 */

export type Promotion = {
  id: number;
  title: string;
  /** Optional small print, shown to clients. */
  details: string;
  /** Dollars off; 0 when it's a percentage instead. */
  amount: number;
  /** Percent off; 0 when it's dollars instead. */
  percent: number;
  /** Service slugs it applies to, comma-separated; empty for every service. */
  services: string;
  /** First and last appointment dates it covers, YYYY-MM-DD. */
  starts: string;
  ends: string;
  created_at: number;
  /** When clients were last sent a notification about it. */
  announced_at: number | null;
};

export function listPromotions(): Promotion[] {
  return db
    .prepare(`SELECT * FROM promotions ORDER BY starts DESC, id DESC`)
    .all() as Promotion[];
}

/** Offers covering this appointment date. */
export function promotionsOn(date: string): Promotion[] {
  return db
    .prepare(`SELECT * FROM promotions WHERE starts <= ? AND ends >= ? ORDER BY id`)
    .all(date, date) as Promotion[];
}

/** Offers that are on now or start later: the ones clients can still use. */
export function currentAndUpcomingPromotions(today: string): Promotion[] {
  return db
    .prepare(`SELECT * FROM promotions WHERE ends >= ? ORDER BY starts, id`)
    .all(today) as Promotion[];
}

export function slugsOf(promo: Promotion): string[] {
  return promo.services ? promo.services.split(",").filter(Boolean) : [];
}

export function appliesTo(promo: Promotion, slug: string): boolean {
  const slugs = slugsOf(promo);
  return slugs.length === 0 || slugs.includes(slug);
}

/** Dollars off a service at this price (shared with the booking page). */
export const promoAmount = (promo: Promotion, price: number) => offerAmount(promo, price);

/** "$5 off" or "15% off". */
export const promoValue = offerValue;

/** The offers a client's browser needs: on now, or starting later. */
export function clientOffers(today: string): ClientOffer[] {
  return currentAndUpcomingPromotions(today).map((p) => ({
    title: p.title,
    details: p.details,
    amount: p.amount,
    percent: p.percent,
    slugs: slugsOf(p),
    starts: p.starts,
    ends: p.ends,
  }));
}

/** "Brow Lamination and Korean Lash Lift", or "every service". */
export function promoServices(promo: Promotion): string {
  const names = slugsOf(promo)
    .map((slug) => services.find((s) => s.slug === slug)?.name)
    .filter((n): n is string => Boolean(n));
  if (names.length === 0) return "every service";
  if (names.length === 1) return names[0];
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

/** The best offer for one service on one date, if any. */
export function bestPromotion(
  slug: string,
  date: string,
  price: number,
): { promo: Promotion; amount: number } | null {
  let best: { promo: Promotion; amount: number } | null = null;
  for (const promo of promotionsOn(date)) {
    if (!appliesTo(promo, slug)) continue;
    const amount = promoAmount(promo, price);
    if (amount > 0 && (!best || amount > best.amount)) best = { promo, amount };
  }
  return best;
}

export type Discount = {
  discount: number;
  promoId: number | null;
  /** What it's called; null for the loyalty reward or none. */
  note: string | null;
  /** Set for a refer-a-friend discount, so it isn't taken for the reward. */
  kind: "friend" | "thanks" | null;
};

/**
 * The discount for one booked service: the client's best reward or the best
 * offer, whichever is more. Ties go to the offer, so the reward is saved.
 */
export function chooseDiscount(
  rewards: Reward[],
  slug: string,
  date: string,
  price: number,
): Discount {
  const offer = bestPromotion(slug, date, price);
  const reward = bestReward(rewards);
  if (offer && offer.amount >= (reward?.amount ?? 0)) {
    return { discount: offer.amount, promoId: offer.promo.id, note: offer.promo.title, kind: null };
  }
  if (!reward) return { discount: 0, promoId: null, note: null, kind: null };
  return {
    discount: Math.min(reward.amount, price),
    promoId: null,
    note: reward.kind === "loyalty" ? null : reward.note,
    kind: reward.kind === "loyalty" ? null : reward.kind,
  };
}

export type PromotionInput = {
  title: string;
  details: string;
  amount: number;
  percent: number;
  services: string[];
  starts: string;
  ends: string;
};

export function createPromotion(input: PromotionInput): number {
  const info = db
    .prepare(
      `INSERT INTO promotions (title, details, amount, percent, services, starts, ends, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      input.title,
      input.details,
      input.amount,
      input.percent,
      input.services.join(","),
      input.starts,
      input.ends,
      Date.now(),
    );
  return Number(info.lastInsertRowid);
}

/** Stops an offer from today onwards; appointments already booked keep it. */
export function endPromotion(id: number, yesterday: string): void {
  db.prepare(`UPDATE promotions SET ends = MIN(ends, ?) WHERE id = ?`).run(yesterday, id);
}

/**
 * Moves an offer's last day, later or earlier. Also brings back one that
 * has finished. Returns what's wrong, or null once it's saved.
 */
export function changePromotionEnd(id: number, ends: string, today: string): string | null {
  const promo = db.prepare(`SELECT * FROM promotions WHERE id = ?`).get(id) as
    | Promotion
    | undefined;
  if (!promo) return "That offer has been deleted.";
  // Round trip, so "2027-02-31" is caught as well as nonsense.
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ends) || indexToDate(dateToIndex(ends)) !== ends) {
    return "Pick the new last day.";
  }
  if (ends < today) return "Pick today or a later day.";
  if (ends < promo.starts) return "The last day is before the first day.";
  db.prepare(`UPDATE promotions SET ends = ? WHERE id = ?`).run(ends, id);
  return null;
}

/**
 * Marks an offer as announced. False if it already was, so two taps can't
 * send it twice.
 */
export function claimAnnouncement(id: number): boolean {
  return (
    db
      .prepare(`UPDATE promotions SET announced_at = ? WHERE id = ? AND announced_at IS NULL`)
      .run(Date.now(), id).changes === 1
  );
}

export function deletePromotion(id: number): void {
  db.prepare(`DELETE FROM promotions WHERE id = ?`).run(id);
}
