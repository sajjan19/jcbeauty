import type { Booking } from "./bookings";

/**
 * A visit of several services as one booking: their names together, the
 * first one's start and reference, the last one's end, prices added up.
 */
export function mergeVisit(visit: Booking[]): Booking {
  if (visit.length <= 1) return visit[0];
  const first = visit[0];
  const last = visit[visit.length - 1];
  return {
    ...first,
    service_name: visit.map((v) => v.service_name).join(" + "),
    price: visit.reduce((sum, v) => sum + v.price, 0),
    discount: visit.reduce((sum, v) => sum + v.discount, 0),
    // Offers and the reward on different services, named together.
    discount_note:
      [
        ...new Set(
          visit
            .filter((v) => v.discount > 0)
            .map((v) => v.discount_note || "your 6th visit reward"),
        ),
      ].join(" and ") || null,
    duration_minutes: last.end_minutes - first.start_minutes,
    end_minutes: last.end_minutes,
  };
}

/** Bookings grouped into visits, each in order; the visits keep the order given. */
export function groupVisits(bookings: Booking[]): Booking[][] {
  const visits = new Map<string, Booking[]>();
  for (const b of bookings) {
    const key = b.visit_id ?? b.reference;
    visits.set(key, [...(visits.get(key) ?? []), b]);
  }
  return [...visits.values()].map((v) =>
    v.sort((a, b) => a.date.localeCompare(b.date) || a.start_minutes - b.start_minutes),
  );
}
