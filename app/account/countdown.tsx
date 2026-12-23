"use client";

import { TimeLeft, useNow } from "@/components/time-left";
import { dateToIndex, secondsUntil, studioNow } from "@/lib/time";
import dash from "./dashboard.module.css";

/** The same thing in words, for screen readers. */
function inWords(date: string): string {
  const days = dateToIndex(date) - dateToIndex(studioNow().date);
  if (days <= 0) return "Your visit is today.";
  if (days === 1) return "Your next visit is tomorrow.";
  return `Your next visit is in ${days < 14 ? `${days} days` : `${Math.round(days / 7)} weeks`}.`;
}

/** Days, hours, minutes and seconds until their appointment. */
export function Countdown({
  date,
  start,
  end,
  now: initial,
}: {
  date: string;
  start: number;
  end: number;
  /** When the server drew the page, in seconds. */
  now: number;
}) {
  const left = secondsUntil(date, start, useNow(initial));

  if (left <= 0) {
    // Until it's over; after that the page moves on to the next one.
    return left > (start - end) * 60 ? (
      <p className={dash.now} data-show>
        Your visit is happening now.
      </p>
    ) : null;
  }

  return (
    <div data-show>
      <p className="sr-only" suppressHydrationWarning>
        {inWords(date)}
      </p>
      <TimeLeft seconds={left} className={dash.countdown} countClass={dash.count} />
    </div>
  );
}
