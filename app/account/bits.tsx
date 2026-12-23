import type { Booking } from "@/lib/bookings";
import { offeredServices } from "@/lib/site-content";
import { formatDateLong, formatTime12 } from "@/lib/time";
import styles from "./page.module.css";

/* Small pieces shared by the account pages. */

const asDate = (date: string) => new Date(`${date}T12:00:00Z`);
const fmt = (date: string, options: Intl.DateTimeFormatOptions) =>
  asDate(date).toLocaleDateString("en-CA", { timeZone: "UTC", ...options });

export const daysBetween = (from: string, to: string) =>
  Math.round((asDate(to).getTime() - asDate(from).getTime()) / 86_400_000);
export const weekday = (date: string) => fmt(date, { weekday: "long" });
export const monthDay = (date: string) => fmt(date, { month: "long", day: "numeric" });
export const monthYear = (date: string) => fmt(date, { month: "long", year: "numeric" });

/** The booking page with a whole visit picked, or null if she's stopped any of it. */
export function againHref(visit: Booking[]): string | null {
  const offered = new Set(offeredServices().map((s) => s.slug));
  if (!visit.every((b) => offered.has(b.service_slug))) return null;
  return `/book?${visit.map((b) => `service=${b.service_slug}`).join("&")}`;
}

/** A little calendar page: the month over the day. */
export function DateTile({ date, large = false }: { date: string; large?: boolean }) {
  return (
    <span
      className={`${styles.dateTile} ${large ? styles.dateTileLarge : ""}`}
      role="img"
      aria-label={formatDateLong(date)}
    >
      <span className={styles.dateMonth}>
        {fmt(date, { month: "short" }).replace(".", "")}
      </span>
      <span className={styles.dateDay}>{Number(date.slice(8, 10))}</span>
    </span>
  );
}

export function CalendarLink({ reference }: { reference: string }) {
  return (
    <a href={`/account/calendar/${reference}`} className={styles.calendarLink}>
      <svg
        viewBox="0 0 16 16"
        width="14"
        height="14"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        aria-hidden="true"
      >
        <rect x="1.75" y="3" width="12.5" height="11.25" rx="1.5" />
        <path d="M1.75 6.5h12.5M5.25 1.75v2.5M10.75 1.75v2.5M8 8.5v3.5M6.25 10.25h3.5" />
      </svg>
      Add to calendar
    </a>
  );
}

export function Price({ price, discount }: { price: number; discount: number }) {
  if (!discount) return <span className={styles.visitPrice}>${price}</span>;
  return (
    <span className={styles.visitPrice}>
      <s className={styles.wasPrice}>${price}</s> ${price - discount}
    </span>
  );
}

/** "12:00 PM to 2:15 PM", without a time splitting over two lines. */
export function TimeRange({ booking: b }: { booking: Booking }) {
  const whole = (minutes: number) => formatTime12(minutes).replace(" ", "\u00a0");
  return (
    <>
      {whole(b.start_minutes)} to {whole(b.end_minutes)}
    </>
  );
}
