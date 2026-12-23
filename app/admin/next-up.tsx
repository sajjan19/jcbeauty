"use client";

import { TimeLeft, useNow } from "@/components/time-left";
import { dateToIndex, formatDateShort, formatTime12, secondsUntil, studioMoment } from "@/lib/time";
import styles from "./next-up.module.css";

export type NextVisit = {
  reference: string;
  name: string;
  service: string;
  date: string;
  start: number;
};

/**
 * Who's in next, and how long until then. Gets the next few confirmed visits,
 * so when one starts it moves on to the one after without a reload.
 */
export function NextUp({ visits, now: initial }: { visits: NextVisit[]; now: number }) {
  const now = useNow(initial);
  const next = visits.find((v) => secondsUntil(v.date, v.start, now) > 0);
  if (!next) return null;

  const days = dateToIndex(next.date) - dateToIndex(studioMoment(now * 1000).date);
  const day = days === 0 ? "today" : days === 1 ? "tomorrow" : formatDateShort(next.date);

  return (
    <section className={styles.next} aria-label="Next appointment">
      <div className={styles.who}>
        <p className={styles.name}>Next: {next.name}</p>
        <p className={styles.what}>
          {next.service}, {day} at {formatTime12(next.start).replace(" ", "\u00a0")}
        </p>
      </div>
      <TimeLeft
        seconds={secondsUntil(next.date, next.start, now)}
        className={styles.left}
        countClass={styles.count}
      />
    </section>
  );
}
