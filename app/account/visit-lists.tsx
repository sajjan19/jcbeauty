import Link from "next/link";
import type { Booking } from "@/lib/bookings";
import { formatTime12, momentIndex, studioNow } from "@/lib/time";
import { groupVisits, mergeVisit } from "@/lib/visits";
import { againHref, CalendarLink, DateTile, Price, weekday } from "./bits";
import { ChangeLink, RequestLine } from "./next-visit";
import styles from "./page.module.css";

/** Their visits: still to come (soonest first), and been (newest first). */
export function splitVisits(bookings: Booking[]) {
  const now = studioNow();
  const at = momentIndex(now.date, now.minutes);
  const visits = groupVisits(bookings.filter((b) => b.status !== "cancelled"));
  const over = (v: Booking[]) =>
    momentIndex(v[0].date, v[v.length - 1].end_minutes) <= at;
  return {
    upcoming: visits.filter((v) => !over(v)).reverse(),
    // One she never confirmed didn't happen.
    done: visits.filter((v) => over(v) && v.every((b) => b.status === "confirmed")),
  };
}

/** Visits still to come, each with what they can do about it. */
export function ComingUp({ title, visits }: { title: string; visits: Booking[][] }) {
  return (
    <section className={styles.block} data-show>
      <h2 className={styles.sectionTitle}>{title}</h2>
      <ul className={styles.visitList}>
        {visits.map((visit) => {
          const b = mergeVisit(visit);
          return (
            <li key={b.id} className={styles.visit}>
              <DateTile date={b.date} />
              <span className={styles.visitMain}>
                <span className={styles.visitService}>{b.service_name}</span>
                <span className={styles.visitWhen}>
                  {weekday(b.date)}, {formatTime12(b.start_minutes)}
                  {visit.some((v) => v.status === "pending") && ", waiting for Japman"}
                </span>
                <RequestLine visit={visit} />
                <span className={styles.visitLinks}>
                  <CalendarLink reference={b.reference} />
                  <ChangeLink reference={b.reference} />
                </span>
              </span>
              <Price price={b.price} discount={b.discount} />
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Visits they've had, newest first. */
export function PastVisits({ visits }: { visits: Booking[][] }) {
  if (visits.length === 0) return null;
  return (
    <div className={styles.block}>
      <h2 className={styles.sectionTitle}>Past visits</h2>
      <ul className={styles.visitList}>
        {visits.map((visit) => {
          const b = mergeVisit(visit);
          const again = againHref(visit);
          return (
            <li key={b.id} className={styles.visit}>
              <DateTile date={b.date} />
              <span className={styles.visitMain}>
                <span className={styles.visitService}>{b.service_name}</span>
                {again && (
                  <Link href={again} className={styles.againLink}>
                    Book again
                  </Link>
                )}
              </span>
              <Price price={b.price} discount={b.discount} />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
