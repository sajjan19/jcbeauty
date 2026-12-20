/**
 * The offer arithmetic, shared by the server (which charges it) and the
 * booking page (which shows it), so the two always agree. No database here.
 */

/** What a client's browser gets to know about an offer. */
export type ClientOffer = {
  title: string;
  details: string;
  amount: number;
  percent: number;
  /** Service slugs; empty for every service. */
  slugs: string[];
  starts: string;
  ends: string;
};

/** Dollars off a service at this price. Never more than the price. */
export function offerAmount(
  offer: { amount: number; percent: number },
  price: number,
): number {
  const off = offer.amount > 0 ? offer.amount : Math.round((price * offer.percent) / 100);
  return Math.max(0, Math.min(off, price));
}

/** "$5 off" or "15% off". */
export function offerValue(offer: { amount: number; percent: number }): string {
  return offer.amount > 0 ? `$${offer.amount} off` : `${offer.percent}% off`;
}

export function offerCovers(offer: ClientOffer, slug: string, date: string): boolean {
  return (
    offer.starts <= date &&
    offer.ends >= date &&
    (offer.slugs.length === 0 || offer.slugs.includes(slug))
  );
}

/**
 * Prices a visit the way the server books it: each service gets the best
 * offer or the loyalty reward, whichever is more (ties go to the offer, so
 * the reward is saved). The reward can only be used once per visit.
 */
export function priceVisit(
  services: { slug: string; name: string; price: number }[],
  date: string | null,
  reward: number,
  offers: ClientOffer[],
): { full: number; off: number; notes: string[] } {
  let rewardLeft = reward;
  let off = 0;
  const notes: string[] = [];
  for (const s of services) {
    let best: { title: string; amount: number } | null = null;
    if (date) {
      for (const offer of offers) {
        if (!offerCovers(offer, s.slug, date)) continue;
        const amount = offerAmount(offer, s.price);
        if (amount > 0 && (!best || amount > best.amount)) best = { title: offer.title, amount };
      }
    }
    if (best && best.amount >= rewardLeft) {
      off += best.amount;
      notes.push(
        services.length > 1
          ? `${best.title}: $${best.amount} off ${s.name}`
          : `${best.title}: $${best.amount} off`,
      );
    } else if (rewardLeft > 0) {
      const amount = Math.min(rewardLeft, s.price);
      off += amount;
      notes.push(`Loyalty reward: $${amount} off your 6th visit`);
      rewardLeft = 0;
    }
  }
  return {
    full: services.reduce((sum, s) => sum + s.price, 0),
    off,
    notes,
  };
}
