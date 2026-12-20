import "server-only";

import { db } from "./db";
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
 * and the stamp or reward it held goes with it.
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
  /** Rewards they've had (or have booked). */
  rewardsEarned: number;
};

export function loyaltyFor(email: string, today = studioNow().date): LoyaltyStatus {
  const row = db
    .prepare(
      `SELECT
         SUM(CASE WHEN status = 'confirmed' AND date < ?
                       AND (discount = 0 OR promo_id IS NOT NULL)
                  THEN 1 ELSE 0 END) AS completed,
         SUM(CASE WHEN status <> 'cancelled' AND discount > 0 AND promo_id IS NULL
                  THEN 1 ELSE 0 END) AS rewards
       FROM bookings
       WHERE LOWER(email) = LOWER(?)`,
    )
    .get(today, email.trim()) as { completed: number | null; rewards: number | null };

  const completed = row.completed ?? 0;
  const rewards = row.rewards ?? 0;
  const owed = completed - rewards * loyalty.stampsNeeded;

  return {
    stamps: Math.max(0, Math.min(owed, loyalty.stampsNeeded)),
    rewardReady: owed >= loyalty.stampsNeeded,
    rewardsEarned: rewards,
  };
}

/** The discount a new booking for this email should get, in dollars. */
export function discountForNextBooking(email: string): number {
  return loyaltyFor(email).rewardReady ? loyalty.reward : 0;
}
