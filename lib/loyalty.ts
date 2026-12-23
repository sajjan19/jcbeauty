import "server-only";

import { db } from "./db";
import type { Reward } from "./offer-math";
import { thankYousFor } from "./referrals";
import { studioNow } from "./time";

/**
 * The loyalty programme: every 6th appointment is $10 off.
 *
 * A visit earns a stamp once it has happened: the appointment is confirmed
 * and its date has passed. Five stamps make the next booking the reward.
 * Visits that were themselves the reward don't earn a stamp, so the count
 * starts over after each one.
 *
 * Worked out from bookings by email every time rather than stored, so it
 * can never drift out of step with her calendar: cancel an appointment
 * and the stamp or reward it held goes with it. What Japman adds or takes off
 * by hand (clients.loyalty_extra, in stamps) is counted on top.
 */
export const loyalty = {
  /** Paid visits needed before the reward. */
  stampsNeeded: 5,
  /** Dollars off the reward visit. */
  reward: 10,
} as const;

export type LoyaltyStatus = {
  /** Stamps towards the next reward, 0 to 5. */
  stamps: number;
  /** True when their next booking will be the $10-off one. */
  rewardReady: boolean;
  /** Rewards waiting to be used, one per booking. */
  rewardsReady: number;
};

/** Stamps not yet spent on a reward, and rewards they've had or have booked. */
function count(email: string, today: string): { owed: number; used: number } {
  const row = db
    .prepare(
      `SELECT
         SUM(CASE WHEN status = 'confirmed' AND date < ?
                       AND (discount = 0 OR promo_id IS NOT NULL OR discount_kind IS NOT NULL)
                  THEN 1 ELSE 0 END) AS completed,
         SUM(CASE WHEN status <> 'cancelled' AND discount > 0 AND promo_id IS NULL
                       AND discount_kind IS NULL
                  THEN 1 ELSE 0 END) AS rewards
       FROM bookings
       WHERE LOWER(email) = LOWER(?)`,
    )
    .get(today, email.trim()) as { completed: number | null; rewards: number | null };

  const by = db
    .prepare(
      `SELECT loyalty_extra AS extra FROM clients WHERE LOWER(email) = LOWER(?) AND email <> ''`,
    )
    .get(email.trim()) as { extra: number } | undefined;
  const used = row.rewards ?? 0;
  return {
    owed: (row.completed ?? 0) - used * loyalty.stampsNeeded + (by?.extra ?? 0),
    used,
  };
}

export function loyaltyFor(email: string, today = studioNow().date): LoyaltyStatus {
  const { owed } = count(email, today);
  return {
    stamps: Math.max(0, Math.min(owed, loyalty.stampsNeeded)),
    rewardReady: owed >= loyalty.stampsNeeded,
    rewardsReady: Math.max(0, Math.floor(owed / loyalty.stampsNeeded)),
  };
}

/** A client's card as Japman sees and edits it. */
export type ClientLoyalty = {
  /** Stamps on top of any full cards. */
  stamps: number;
  ready: number;
  used: number;
  /** Refer-a-friend thank-yous waiting; those can't be edited. */
  thanks: number;
  needed: number;
  amount: number;
};

export function clientLoyalty(email: string, today = studioNow().date): ClientLoyalty {
  const { owed, used } = count(email, today);
  return {
    stamps: Math.max(0, owed) % loyalty.stampsNeeded,
    ready: Math.max(0, Math.floor(owed / loyalty.stampsNeeded)),
    used,
    thanks: thankYousFor(email, today).length,
    needed: loyalty.stampsNeeded,
    amount: loyalty.reward,
  };
}

/** Sets a client's card to what Japman chose; visits keep adding to it. */
export const setClientLoyalty = db.transaction(
  (clientId: number, ready: number, stamps: number): ClientLoyalty | null => {
    const client = db
      .prepare(`SELECT email FROM clients WHERE id = ? AND email <> ''`)
      .get(clientId) as { email: string } | undefined;
    if (!client) return null;
    const { owed } = count(client.email, studioNow().date);
    db.prepare(`UPDATE clients SET loyalty_extra = loyalty_extra + ? WHERE id = ?`).run(
      ready * loyalty.stampsNeeded + stamps - owed,
      clientId,
    );
    return clientLoyalty(client.email);
  },
);

/**
 * What a new booking for this email has coming off it: the loyalty reward,
 * and a thank-you for each friend they've sent. Each is used once.
 */
export function rewardsFor(email: string): Reward[] {
  if (!email.trim()) return [];
  return [
    ...(loyaltyFor(email).rewardReady
      ? [{ amount: loyalty.reward, kind: "loyalty" as const, note: "Loyalty reward" }]
      : []),
    ...thankYousFor(email),
  ];
}
