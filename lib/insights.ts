import "server-only";

import { listBookings, type Booking } from "./bookings";
import { dueFor, extraOff, received, tipOn } from "./paid";
import { normalizePhone } from "./phone";
import { rebookMessage } from "./rebook-message";
import { addDays, dateToIndex, studioNow, weekday } from "./time";

/**
 * Japman's numbers for a stretch of time: what she's made, how busy she's
 * been, which services and which clients.
 *
 * "Made" means confirmed appointments that have already happened, after
 * any loyalty discount: money that should be in her pocket. Confirmed ones
 * still to come are counted separately as booked, and requests she hasn't
 * confirmed as waiting, so nothing is counted before it's real.
 */

export type RangePreset =
  | "this-month"
  | "last-month"
  | "this-year"
  | "last-year"
  | "all"
  | "custom";

export type Range = {
  preset: RangePreset;
  from: string;
  to: string;
  label: string;
};

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function monthStart(y: number, m: number): string {
  return `${y}-${String(m).padStart(2, "0")}-01`;
}

function monthEnd(y: number, m: number): string {
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return `${y}-${String(m).padStart(2, "0")}-${String(days).padStart(2, "0")}`;
}

/** Works out the dates for a preset, or checks a custom pair. */
export function resolveRange(
  preset: string | undefined,
  from: string | undefined,
  to: string | undefined,
): Range {
  const today = studioNow().date;
  const [y, m] = today.split("-").map(Number);

  if (preset === "custom" && from && to && DATE_RE.test(from) && DATE_RE.test(to)) {
    const [a, b] = from <= to ? [from, to] : [to, from];
    return { preset: "custom", from: a, to: b, label: `${shortDate(a)} to ${shortDate(b)}` };
  }
  if (preset === "last-month") {
    const ly = m === 1 ? y - 1 : y;
    const lm = m === 1 ? 12 : m - 1;
    return { preset, from: monthStart(ly, lm), to: monthEnd(ly, lm), label: `${MONTHS[lm - 1]} ${ly}` };
  }
  if (preset === "this-year") {
    return { preset, from: `${y}-01-01`, to: `${y}-12-31`, label: String(y) };
  }
  if (preset === "last-year") {
    return { preset, from: `${y - 1}-01-01`, to: `${y - 1}-12-31`, label: String(y - 1) };
  }
  if (preset === "all") {
    const all = listBookings({});
    const first = all.reduce((min, b) => (b.date < min ? b.date : min), today);
    const last = all.reduce((max, b) => (b.date > max ? b.date : max), today);
    return { preset, from: first, to: last, label: "All time" };
  }
  return {
    preset: "this-month",
    from: monthStart(y, m),
    to: monthEnd(y, m),
    label: `${MONTHS[m - 1]} ${y}`,
  };
}

export function shortDate(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return `${MONTHS[m - 1].slice(0, 3)} ${d}, ${y}`;
}

export type Period = {
  key: string;
  label: string;
  earned: number;
  booked: number;
  appointments: number;
};

export type ServiceLine = {
  name: string;
  appointments: number;
  earned: number;
};

export type ClientLine = {
  name: string;
  visits: number;
  earned: number;
};

/** One of the top clients, with what put them there. */
export type TopClient = ClientLine & {
  key: string;
  phone: string;
  /** Out of everything made in this period, as a whole percent. */
  share: number;
  /** What they came for in this period, newest first. */
  came: { id: number; date: string; service: string; paid: number; off: number; tip: number }[];
  /** Every visit up to today, whatever the period. */
  ever: { visits: number; earned: number; first: string; last: string };
  /** Their next confirmed appointment, if there is one. */
  next: { date: string; startMinutes: number; service: string } | null;
};

export type FollowUp = {
  /** Their last visit, which the "Texted" mark is kept on. */
  bookingId: number;
  name: string;
  phone: string;
  email: string;
  lastDate: string;
  lastService: string;
  /** The text inviting them back, filled in and ready to send. */
  message: string;
  /** The day she texted them about it, or null. */
  textedOn: string | null;
  daysSince: number;
  visits: number;
};

export type Insights = {
  range: Range;
  /** The same length of time just before, for comparison. Null for all time. */
  previous: { label: string; earned: number; done: number } | null;
  /** Of this period's clients, how many have been in more than once. */
  returningClients: number;
  /** Appointments (done and booked) by weekday, Sunday first. */
  weekdays: { day: string; appointments: number; earned: number }[];
  /** Regulars who haven't been back in a while and have nothing booked. */
  followUps: FollowUp[];
  /** In once, lately, with nothing booked: a second visit makes a regular. */
  notRebooked: FollowUp[];
  /** Confirmed, already happened, after discounts. */
  earned: number;
  done: number;
  /** Confirmed, still to come in this range. */
  booked: number;
  bookedCount: number;
  /** Requests she hasn't confirmed yet, still to come in this range. */
  waiting: number;
  waitingCount: number;
  cancelledCount: number;
  cancelledValue: number;
  clients: number;
  /** Whose very first appointment falls in this range. */
  newClients: number;
  average: number;
  hours: number;
  /** Tips she has typed in. */
  tips: number;
  /** Rewards, offers and anything else taken off. */
  discounts: number;
  /** By month for long ranges, by day for a month or less. */
  periods: Period[];
  periodUnit: "month" | "day";
  services: ServiceLine[];
  topClients: TopClient[];
  /** Everything in the range that wasn't cancelled, newest first. */
  appointments: (Booking & { state: "done" | "booked" | "waiting" | "missed" })[];
};


/** How long without a visit before a client is worth a nudge. */
export const FOLLOW_UP_DAYS = 42;

function personKey(b: Booking): string {
  return b.email.trim().toLowerCase() || normalizePhone(b.phone) || b.client_name.toLowerCase();
}

export function getInsights(range: Range): Insights {
  const now = studioNow();
  const happened = (b: Booking) =>
    b.date < now.date || (b.date === now.date && b.end_minutes <= now.minutes);

  // Ones still to come count at their price, whatever was typed in before.
  const paid = (b: Booking) => (happened(b) ? received(b) : dueFor(b));

  const inRange = listBookings({ from: range.from, to: range.to });
  const live = inRange.filter((b) => b.status !== "cancelled");
  const cancelled = inRange.filter((b) => b.status === "cancelled");

  const done = live.filter((b) => b.status === "confirmed" && happened(b));
  const booked = live.filter((b) => b.status === "confirmed" && !happened(b));
  const waiting = live.filter((b) => b.status === "pending" && !happened(b));

  const sum = (list: Booking[]) => list.reduce((s, b) => s + paid(b), 0);
  const earned = sum(done);

  // By month, or by day when the range is a month or shorter.
  const days = dateToIndex(range.to) - dateToIndex(range.from) + 1;
  const unit: "month" | "day" = days > 31 ? "month" : "day";
  const periods = new Map<string, Period>();
  if (unit === "day") {
    for (let d = range.from; d <= range.to; d = addDays(d, 1)) {
      const [, m, dd] = d.split("-").map(Number);
      periods.set(d, { key: d, label: `${MONTHS[m - 1].slice(0, 3)} ${dd}`, earned: 0, booked: 0, appointments: 0 });
    }
  } else {
    let [y, m] = range.from.split("-").map(Number);
    const [ty, tm] = range.to.split("-").map(Number);
    while (y < ty || (y === ty && m <= tm)) {
      const key = `${y}-${String(m).padStart(2, "0")}`;
      periods.set(key, { key, label: `${MONTHS[m - 1].slice(0, 3)} ${y}`, earned: 0, booked: 0, appointments: 0 });
      m++;
      if (m > 12) { m = 1; y++; }
    }
  }
  const periodOf = (b: Booking) => periods.get(unit === "day" ? b.date : b.date.slice(0, 7));
  for (const b of done) {
    const p = periodOf(b);
    if (p) { p.earned += paid(b); p.appointments++; }
  }
  for (const b of booked) {
    const p = periodOf(b);
    if (p) { p.booked += paid(b); p.appointments++; }
  }

  // Services and clients, from what she's actually done.
  const services = new Map<string, ServiceLine>();
  for (const b of done) {
    const line = services.get(b.service_name) ?? { name: b.service_name, appointments: 0, earned: 0 };
    line.appointments++;
    line.earned += paid(b);
    services.set(b.service_name, line);
  }

  const clients = new Map<string, ClientLine>();
  for (const b of done) {
    const key = personKey(b);
    const line = clients.get(key) ?? { name: b.client_name, visits: 0, earned: 0 };
    line.visits++;
    line.earned += paid(b);
    clients.set(key, line);
  }


  const state = (b: Booking): "done" | "booked" | "waiting" | "missed" =>
    b.status === "confirmed"
      ? happened(b) ? "done" : "booked"
      : happened(b) ? "missed" : "waiting";

  // ── Compared with the stretch just before ──
  let previous: Insights["previous"] = null;
  if (range.preset !== "all") {
    const len = days;
    let pFrom = addDays(range.from, -len);
    let pTo = addDays(range.from, -1);
    let label = "the period before";
    const [fy, fm] = range.from.split("-").map(Number);
    if (range.preset === "this-month" || range.preset === "last-month") {
      const py = fm === 1 ? fy - 1 : fy;
      const pm = fm === 1 ? 12 : fm - 1;
      pFrom = monthStart(py, pm);
      pTo = monthEnd(py, pm);
      label = MONTHS[pm - 1];
    } else if (range.preset === "this-year" || range.preset === "last-year") {
      pFrom = `${fy - 1}-01-01`;
      pTo = `${fy - 1}-12-31`;
      label = String(fy - 1);
    }
    // Partway through this month or year: compare like with like, the same
    // number of days into the last one, not a finished one.
    if (
      (range.preset === "this-month" || range.preset === "this-year") &&
      now.date < range.to
    ) {
      const sofar = dateToIndex(now.date) - dateToIndex(range.from);
      const capped = addDays(pFrom, sofar);
      if (capped < pTo) {
        pTo = capped;
        label = `${shortDate(pFrom).replace(/, \d{4}$/, "")}–${Number(pTo.slice(-2))}${
          range.preset === "this-year" ? ` ${pFrom.slice(0, 4)}` : ""
        }`;
        if (range.preset === "this-year") {
          label = `${shortDate(pFrom).replace(/, \d{4}$/, "")} – ${shortDate(pTo)}`;
        }
      }
    }
    const before = listBookings({ from: pFrom, to: pTo }).filter(
      (b) => b.status === "confirmed" && happened(b),
    );
    previous = { label, earned: sum(before), done: before.length };
  }

  // ── Returning: had a visit done before this period started ──
  const all = listBookings({});
  const doneEver = all.filter((b) => b.status === "confirmed" && happened(b));
  // Counted up to the end of this period, so it means the same for "all
  // time" as for a single month: been in more than once.
  const visitsByEnd = new Map<string, number>();
  for (const b of doneEver) {
    if (b.date > range.to) continue;
    const key = personKey(b);
    visitsByEnd.set(key, (visitsByEnd.get(key) ?? 0) + 1);
  }
  const returningClients = [...clients.keys()].filter(
    (k) => (visitsByEnd.get(k) ?? 0) >= 2,
  ).length;

  // ── Busiest days ──
  const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const weekdays = WEEKDAYS.map((day) => ({ day, appointments: 0, earned: 0 }));
  for (const b of [...done, ...booked]) {
    const w = weekdays[weekday(b.date)];
    w.appointments++;
    w.earned += paid(b);
  }

  // ── Due for a rebook: last visit over 6 weeks ago, nothing coming up ──
  const upcomingKeys = new Set(
    all
      .filter((b) => b.status !== "cancelled" && !happened(b))
      .map(personKey),
  );
  const latest = new Map<string, { last: Booking; visits: number; days: Set<string> }>();
  for (const b of doneEver) {
    const key = personKey(b);
    const seen = latest.get(key);
    if (!seen) latest.set(key, { last: b, visits: 1, days: new Set([b.date]) });
    else {
      seen.visits++;
      seen.days.add(b.date);
      if (b.date > seen.last.date) seen.last = b;
    }
  }
  const followUp = (
    { last, visits }: { last: Booking; visits: number },
    kind: "rebook" | "secondvisit",
  ): FollowUp => ({
    bookingId: last.id,
    name: last.client_name,
    phone: last.phone,
    email: last.email,
    lastDate: last.date,
    lastService: last.service_name,
    message: rebookMessage(last, now.date, kind),
    textedOn: last.rebook_texted_on,
    daysSince: dateToIndex(now.date) - dateToIndex(last.date),
    visits,
  });
  // Eight still to text, then the latest ones she has, so nobody gets it twice.
  const textedLast = (list: FollowUp[]) => [
    ...list.filter((f) => !f.textedOn).slice(0, 8),
    ...list
      .filter((f) => f.textedOn)
      .sort((a, b) => b.textedOn!.localeCompare(a.textedOn!))
      .slice(0, 8),
  ];
  const nothingBooked = [...latest.entries()]
    .filter(([key]) => !upcomingKeys.has(key))
    .map(([, line]) => line);

  const followUps = textedLast(
    nothingBooked
      .map((line) => followUp(line, "rebook"))
      .filter((f) => f.daysSince >= FOLLOW_UP_DAYS)
      // A thank-you sent soon after the visit isn't this text.
      .map((f) =>
        f.textedOn && f.textedOn < addDays(f.lastDate, FOLLOW_UP_DAYS)
          ? { ...f, textedOn: null }
          : f,
      )
      // Regulars first: they're the ones most worth a message.
      .sort((a, b) => b.visits - a.visits || a.daysSince - b.daysSince),
  );

  // ── New and not rebooked: in on one day only, until they're due above ──
  const notRebooked = textedLast(
    nothingBooked
      .filter((line) => line.days.size === 1)
      .map((line) => followUp(line, "secondvisit"))
      .filter((f) => f.daysSince >= 1 && f.daysSince < FOLLOW_UP_DAYS)
      // The longest wait first: they're the closest to being due.
      .sort((a, b) => b.daysSince - a.daysSince),
  );

  // ── New: their first ever appointment (done or booked) is in this period ──
  const firsts = new Map<string, Booking>();
  for (const b of all) {
    if (b.status === "cancelled") continue;
    const key = personKey(b);
    const seen = firsts.get(key);
    if (!seen || b.date < seen.date || (b.date === seen.date && b.start_minutes < seen.start_minutes)) {
      firsts.set(key, b);
    }
  }
  const newClients = [...firsts.values()].filter(
    (b) => b.date >= range.from && b.date <= range.to,
  ).length;

  // ── Top clients: by what they've paid, then by how often they came ──
  const newestFirst = (a: Booking, b: Booking) =>
    b.date.localeCompare(a.date) || b.start_minutes - a.start_minutes;
  const topClients: TopClient[] = [...clients.entries()]
    .sort(([, a], [, b]) => b.earned - a.earned || b.visits - a.visits)
    .slice(0, 5)
    .map(([key, line]) => {
      const theirs = (b: Booking) => personKey(b) === key;
      const ever = doneEver.filter(theirs).sort(newestFirst);
      const next = all
        .filter((b) => b.status === "confirmed" && !happened(b) && theirs(b))
        .sort(newestFirst)
        .at(-1);
      return {
        ...line,
        key,
        phone: ever.find((b) => b.phone)?.phone ?? "",
        share: earned > 0 ? Math.round((line.earned / earned) * 100) : 0,
        came: done.filter(theirs).sort(newestFirst).map((b) => ({
          id: b.id,
          date: b.date,
          service: b.service_name,
          paid: paid(b),
          off: b.discount + extraOff(b),
          tip: tipOn(b),
        })),
        ever: {
          visits: ever.length,
          earned: sum(ever),
          first: ever[ever.length - 1].date,
          last: ever[0].date,
        },
        next: next
          ? { date: next.date, startMinutes: next.start_minutes, service: next.service_name }
          : null,
      };
    });

  return {
    range,
    previous,
    returningClients,
    weekdays,
    followUps,
    notRebooked,
    earned,
    done: done.length,
    booked: sum(booked),
    bookedCount: booked.length,
    waiting: sum(waiting),
    waitingCount: waiting.length,
    cancelledCount: cancelled.length,
    cancelledValue: cancelled.reduce((s, b) => s + b.price, 0),
    clients: clients.size,
    newClients,
    average: done.length ? Math.round(earned / done.length) : 0,
    hours: Math.round((done.reduce((s, b) => s + b.duration_minutes, 0) / 60) * 10) / 10,
    tips: done.reduce((s, b) => s + tipOn(b), 0),
    discounts: done.reduce((s, b) => s + b.discount + extraOff(b), 0),
    periods: [...periods.values()],
    periodUnit: unit,
    services: [...services.values()].sort((a, b) => b.earned - a.earned),
    topClients,
    appointments: live
      .map((b) => ({ ...b, state: state(b) }))
      .sort((a, b) => b.date.localeCompare(a.date) || b.start_minutes - a.start_minutes),
  };
}
