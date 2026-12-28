/**
 * What an appointment brought in. The price is what it should be; Japman can
 * type in what the client really paid when they tipped or she took some off
 * (paid_total). Whole dollars, like every other price here.
 */

type Money = { price: number; discount: number; paid_total: number | null };

/** The price after a reward or an offer. */
export const dueFor = (b: Omit<Money, "paid_total">) => Math.max(0, b.price - b.discount);

/** What they paid, tip and all. As priced, until she says otherwise. */
export const received = (b: Money) => b.paid_total ?? dueFor(b);

/** How much over or under what it should have been. */
export const tipOn = (b: Money) => Math.max(0, received(b) - dueFor(b));
export const extraOff = (b: Money) => Math.max(0, dueFor(b) - received(b));

export const MAX_PAID = 10_000;
