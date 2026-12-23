import "server-only";

import { getBookingById, listBookings, visitOf, type Booking } from "./bookings";
import { deposit } from "./content";
import { db } from "./db";

/**
 * Whether each appointment's deposit has arrived, ticked off by Japman when
 * the e-transfer does. It's per service, and services booked together are
 * paid for together, so ticking one ticks the whole visit.
 */

export type VisitDeposit = { visit: Booking[]; amount: number; paid: boolean };

export function setDepositPaid(id: number, paid: boolean): void {
  const booking = getBookingById(id);
  if (!booking) return;
  const update = db.prepare(`UPDATE bookings SET deposit_paid_at = ? WHERE id = ?`);
  db.transaction(() => {
    for (const b of visitOf(booking)) update.run(paid ? Date.now() : null, b.id);
  })();
}

/** Every visit from today on with its deposit, soonest first. */
export function upcomingDeposits(today: string): VisitDeposit[] {
  const visits = new Map<string, Booking[]>();
  for (const b of listBookings({ from: today })) {
    if (b.status === "cancelled") continue;
    const key = b.visit_id ?? b.reference;
    visits.set(key, [...(visits.get(key) ?? []), b]);
  }
  return [...visits.values()].map((visit) => ({
    visit,
    amount: deposit.amount * visit.length,
    paid: visit.every((b) => b.deposit_paid_at !== null),
  }));
}
