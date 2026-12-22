import Link from "next/link";
import { findClientByContact, listBookingsForClient } from "@/lib/bookings";
import { loyalty, loyaltyFor } from "@/lib/loyalty";
import { formatDateLong, formatDateShort, formatTime12, studioNow } from "@/lib/time";
import { offerValue } from "@/lib/offer-math";
import { clientOffers } from "@/lib/promotions";
import { touchUpsToShow, type TouchUp } from "@/lib/touch-ups";
import { CategoryIcon } from "@/components/motifs";
import { InstallApp } from "@/components/install-app";
import { NotifyToggle } from "@/components/notify-toggle";
import { Logo } from "@/components/logo";
import { pushConfigured, pushPublicKey } from "@/lib/push";
import { signOut } from "./actions";
import styles from "./page.module.css";

/** A signed-in client's page: their card, what's next, and what's been. */
export function SignedIn({
  email,
  more,
}: {
  email: string;
  /** The footer's links, for the app (which has no footer). */
  more: React.ReactNode;
}) {
  const today = studioNow().date;
  const client = findClientByContact(email);
  const firstName = client?.name.split(" ")[0];
  const status = loyaltyFor(email, today);
  const bookings = listBookingsForClient(email);
  const upcoming = bookings
    .filter((b) => b.date >= today && b.status !== "cancelled")
    .reverse();
  const done = bookings.filter((b) => b.date < today && b.status === "confirmed");
  const past = done.slice(0, 10);
  const first = done[done.length - 1];
  const last = done[0];

  const toGo = loyalty.stampsNeeded - status.stamps;
  const [next, ...later] = upcoming;
  const touchUps = touchUpsToShow(bookings, today);
  const offers = clientOffers(today);
  const bookLabel = status.rewardReady
    ? `Book with $${loyalty.reward} off`
    : "Book an appointment";

  return (
    <section className={styles.page}>
      <div className="container">
        {/* ── Greeting ─────────────────────── */}
        <header className={styles.head}>
          <div>
            <h1 className={styles.hello}>
              {firstName ? `Hi, ${firstName}.` : "Your account."}
            </h1>
            <p className={styles.since}>
              {first
                ? `${done.length} ${done.length === 1 ? "visit" : "visits"} since ${monthYear(first.date)}`
                : next
                  ? "Your first visit is coming up."
                  : "Welcome to JC Beauty."}
            </p>
          </div>
          <div className={styles.headActions}>
            <Link href="/book" className="btn">
              {bookLabel}
            </Link>
            <form action={signOut}>
              <button type="submit" className={styles.signOutButton}>
                Sign out
              </button>
            </form>
          </div>
        </header>

        <div className={styles.layout}>
          {/* ── Loyalty card ─────────────────── */}
          <div className={styles.cardColumn}>
            <article className={styles.loyaltyCard} aria-label="Loyalty card">
              <div className={styles.cardTop}>
                <span className={styles.cardLogo}>
                  <Logo size={40} />
                </span>
                <span className={styles.cardTitle}>Loyalty card</span>
              </div>

              <ol className={styles.stamps}>
                {Array.from({ length: loyalty.stampsNeeded }, (_, i) => (
                  <li
                    key={i}
                    className={`${styles.stamp} ${i < status.stamps ? styles.stampDone : ""}`}
                  >
                    <span className="sr-only">
                      Visit {i + 1}
                      {i < status.stamps ? ", stamped" : ""}
                    </span>
                  </li>
                ))}
                <li
                  className={`${styles.stamp} ${styles.stampReward} ${
                    status.rewardReady ? styles.stampDone : ""
                  }`}
                >
                  ${loyalty.reward}
                </li>
              </ol>

              <p className={styles.cardStatus}>
                {status.rewardReady
                  ? `Your next appointment is $${loyalty.reward} off.`
                  : `${toGo} more ${toGo === 1 ? "visit" : "visits"} until $${loyalty.reward} off.`}
              </p>
              <p className={styles.cardEmail}>{email}</p>
            </article>

            <p className={styles.cardHint}>
              {`Every 6th visit is $${loyalty.reward} off. Visits count once they’ve happened, and the reward comes off automatically when you book.`}
            </p>

            <InstallApp />
            <NotifyToggle publicKey={pushConfigured() ? pushPublicKey() : ""} />
          </div>

          {/* ── Appointments ─────────────────── */}
          <div className={styles.visits}>
            <div className={styles.block}>
              <h2 className={styles.sectionTitle}>
                {upcoming.length > 1 ? "Coming up" : "Next appointment"}
              </h2>

              {next ? (
                <div className={styles.nextCard}>
                  <DateTile date={next.date} large />
                  <div className={styles.nextMain}>
                    <span className={styles.nextService}>{next.service_name}</span>
                    <span className={styles.nextWhen}>
                      {weekday(next.date)}, {formatTime12(next.start_minutes)} to{" "}
                      {formatTime12(next.end_minutes)}
                    </span>
                    <span className={styles.nextMeta}>
                      <span className={`badge badge-${next.status}`}>
                        {next.status === "pending" ? "Waiting for Japman" : "Confirmed"}
                      </span>
                      <Price price={next.price} discount={next.discount} />
                    </span>
                    <CalendarLink reference={next.reference} />
                  </div>
                </div>
              ) : touchUps.length > 0 ? (
                <p className={styles.nothingYet}>Nothing booked yet.</p>
              ) : (
                <div className={styles.emptyCard}>
                  <p className={styles.emptyTitle}>Nothing booked yet.</p>
                  {last && (
                    <p className={styles.emptyText}>
                      Your last visit was {last.service_name} on{" "}
                      {formatDateShort(last.date)}.
                    </p>
                  )}
                  <div className={styles.emptyActions}>
                    {last ? (
                      <Link
                        href={`/book?service=${last.service_slug}`}
                        className="btn btn-sm"
                      >
                        Book it again
                      </Link>
                    ) : (
                      <Link href="/book" className="btn btn-sm">
                        {bookLabel}
                      </Link>
                    )}
                    <Link href="/services" className={styles.quietLink}>
                      See all services
                    </Link>
                  </div>
                </div>
              )}

              {later.length > 0 && (
                <ul className={styles.visitList}>
                  {later.map((b) => (
                    <li key={b.id} className={styles.visit}>
                      <DateTile date={b.date} />
                      <span className={styles.visitMain}>
                        <span className={styles.visitService}>{b.service_name}</span>
                        <span className={styles.visitWhen}>
                          {weekday(b.date)}, {formatTime12(b.start_minutes)}
                          {b.status === "pending" && " · waiting for Japman"}
                        </span>
                        <CalendarLink reference={b.reference} />
                      </span>
                      <Price price={b.price} discount={b.discount} />
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {touchUps.length > 0 && (
              <div className={styles.block}>
                <h2 className={styles.sectionTitle}>Due for a touch-up</h2>
                <div className={styles.touchList}>
                  {touchUps.map((t) => (
                    <TouchUpCard key={t.category} touchUp={t} today={today} />
                  ))}
                </div>
              </div>
            )}

            {offers.length > 0 && (
              <div className={styles.block}>
                <h2 className={styles.sectionTitle}>Offers</h2>
                <ul className={styles.offerList}>
                  {offers.map((o) => (
                    <li key={o.title + o.starts} className={styles.offer}>
                      <span className={styles.offerValue}>{offerValue(o)}</span>
                      <span className={styles.offerMain}>
                        <span className={styles.offerTitle}>{o.title}</span>
                        <span className={styles.offerWhen}>
                          {o.starts > today
                            ? `Appointments from ${formatDateShort(o.starts)} to ${formatDateShort(o.ends)}`
                            : `Appointments until ${formatDateShort(o.ends)}`}
                          . Comes off automatically when you book.
                        </span>
                        {o.details && (
                          <span className={styles.offerDetails}>{o.details}</span>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {past.length > 0 && (
              <div className={styles.block}>
                <h2 className={styles.sectionTitle}>Past visits</h2>
                <ul className={styles.visitList}>
                  {past.map((b) => (
                    <li key={b.id} className={styles.visit}>
                      <DateTile date={b.date} />
                      <span className={styles.visitMain}>
                        <span className={styles.visitService}>{b.service_name}</span>
                        <Link
                          href={`/book?service=${b.service_slug}`}
                          className={styles.againLink}
                        >
                          Book again
                        </Link>
                      </span>
                      <Price price={b.price} discount={b.discount} />
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className={styles.moreBlock}>
              <h2 className={styles.sectionTitle}>More</h2>
              {more}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ── Touch-ups ─────────────────────────────────────────────────────── */

const daysBetween = (from: string, to: string) =>
  Math.round((asDate(to).getTime() - asDate(from).getTime()) / 86_400_000);

/** "3 days", "2 weeks": rounded the way people say it. */
function span(days: number): string {
  if (days < 14) return `${days} ${days === 1 ? "day" : "days"}`;
  const weeks = Math.round(days / 7);
  return `${weeks} weeks`;
}

/** One kind of service that's due: when it was done, when it's next due. */
function TouchUpCard({ touchUp: t, today }: { touchUp: TouchUp; today: string }) {
  const sinceLast = daysBetween(t.last.date, today);
  const untilDue = daysBetween(today, t.due);
  const total = t.weeks * 7;
  // How far along from the last visit to the recommended date.
  const progress = Math.max(4, Math.min(100, Math.round((sinceLast / total) * 100)));
  const overdue = untilDue < 0;
  const status =
    untilDue === 0
      ? "Due today"
      : overdue
        ? `Overdue by ${span(-untilDue)}`
        : `Due in ${span(untilDue)}`;

  return (
    <article className={`${styles.touchCard} ${overdue ? styles.touchOverdue : ""}`}>
      <div className={styles.touchHead}>
        <span className={styles.touchIcon}>
          <CategoryIcon category={t.category} size={26} />
        </span>
        <span className={styles.touchHeading}>
          <span className={styles.touchTitle}>
            {t.name.charAt(0).toUpperCase() + t.name.slice(1)}
          </span>
          <span className={styles.touchService}>{t.last.service_name}</span>
        </span>
        <span className={styles.touchStatus}>{status}</span>
      </div>

      <dl className={styles.touchDates}>
        <div>
          <dt>Last done</dt>
          <dd>{formatDateShort(t.last.date)}</dd>
          <span className={styles.touchAgo}>{span(sinceLast)} ago</span>
        </div>
        <div>
          <dt>Recommended next</dt>
          <dd>{formatDateShort(t.due)}</dd>
          <span className={styles.touchAgo}>about every {t.weeks} weeks</span>
        </div>
      </dl>

      <div
        className={styles.touchTrack}
        role="img"
        aria-label={`${span(sinceLast)} since your last visit, of about ${t.weeks} weeks`}
      >
        <span className={styles.touchFill} style={{ width: `${progress}%` }} />
      </div>

      <Link href={`/book?service=${t.last.service_slug}`} className="btn btn-sm btn-block">
        Book {t.last.service_name}
      </Link>
    </article>
  );
}

/* ── Bits ──────────────────────────────────────────────────────────── */

const asDate = (date: string) => new Date(`${date}T12:00:00Z`);
const fmt = (date: string, options: Intl.DateTimeFormatOptions) =>
  asDate(date).toLocaleDateString("en-CA", { timeZone: "UTC", ...options });

const weekday = (date: string) => fmt(date, { weekday: "long" });
const monthYear = (date: string) => fmt(date, { month: "long", year: "numeric" });

/** A little calendar page: the month over the day. */
function DateTile({ date, large = false }: { date: string; large?: boolean }) {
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

function CalendarLink({ reference }: { reference: string }) {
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

function Price({ price, discount }: { price: number; discount: number }) {
  if (!discount) return <span className={styles.visitPrice}>${price}</span>;
  return (
    <span className={styles.visitPrice}>
      <s className={styles.wasPrice}>${price}</s> ${price - discount}
    </span>
  );
}
