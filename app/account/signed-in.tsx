import Link from "next/link";
import { findClientByContact, listBookingsForClient } from "@/lib/bookings";
import { loyalty, loyaltyFor, rewardsFor } from "@/lib/loyalty";
import { formatDateShort, studioNow } from "@/lib/time";
import { bestReward, offerValue } from "@/lib/offer-math";
import { clientOffers } from "@/lib/promotions";
import { referralAmount, referralCodeFor, thankYousFor } from "@/lib/referrals";
import { touchUpsFromBookings, type TouchUp } from "@/lib/touch-ups";
import { mergeVisit } from "@/lib/visits";
import { CategoryIcon } from "@/components/motifs";
import { InstallApp } from "@/components/install-app";
import { NotifyToggle } from "@/components/notify-toggle";
import { pushConfigured, pushPublicKey } from "@/lib/push";
import { signOut } from "./actions";
import { againHref, daysBetween, monthYear } from "./bits";
import { LoyaltyStamps } from "./loyalty-stamps";
import dash from "./dashboard.module.css";
import { DashboardOpening } from "./dashboard-opening";
import { CareList, NextVisit } from "./next-visit";
import { ReferFriend } from "./refer-friend";
import { TouchTrack } from "./touch-track";
import { ComingUp, PastVisits, splitVisits } from "./visit-lists";
import styles from "./page.module.css";

const AFTERCARE_DAYS = 7;
/** A touch-up this close, or late, is called due. */
const SOON_DAYS = 14;

/** A signed-in client's page: their card, what's next, and what's been. */
export function SignedIn({ email }: { email: string }) {
  const today = studioNow().date;
  const client = findClientByContact(email);
  const firstName = client?.name.split(" ")[0];
  const status = loyaltyFor(email, today);
  const bookings = listBookingsForClient(email);
  const { upcoming, done } = splitVisits(bookings);
  const first = done[done.length - 1];
  const last = done[0];

  const toGo = loyalty.stampsNeeded - status.stamps;
  const [next, ...later] = upcoming;
  // Counts down from the day after a visit, so they always know when to return.
  const touchUps = touchUpsFromBookings(bookings, today);
  const someDue = touchUps.some((t) => daysBetween(today, t.due) <= SOON_DAYS);
  const offers = clientOffers(today);
  const reward = bestReward(rewardsFor(email));
  const bookLabel = reward ? `Book with $${reward.amount} off` : "Book an appointment";

  // Aftercare for the week after a visit, unless they're back that same day.
  const recent =
    last && daysBetween(last[0].date, today) <= AFTERCARE_DAYS && next?.[0].date !== today
      ? last
      : null;
  const again = last ? againHref(last) : null;
  const lastName = last && mergeVisit(last).service_name;
  const since =
    first &&
    `${done.length} ${done.length === 1 ? "visit" : "visits"} since ${monthYear(first[0].date)}`;
  const referral = client ? referralAmount() : 0;

  return (
    <section className={styles.page}>
      <div className={`container ${dash.home}`}>
        <DashboardOpening>
          <header className={dash.head}>
            <div>
              <h1 className={dash.hello}>
                {firstName ? `Hi, ${firstName}.` : "Your account."}
              </h1>
              <p className={dash.sub} data-show>
                {since ??
                  (next ? "Your first visit is coming up." : "Welcome to JC Beauty.")}
              </p>
            </div>
            <div className={dash.headActions}>
              <Link href="/book" className="btn btn-outline">
                {bookLabel}
              </Link>
              <Link
                href="/account/details"
                className={`${styles.signOutButton} ${styles.siteOnly}`}
              >
                Your details
              </Link>
              <form action={signOut} className={styles.siteOnly}>
                <button type="submit" className={styles.signOutButton}>
                  Sign out
                </button>
              </form>
            </div>
          </header>

          <div className={dash.columns}>
            <div className={dash.main}>
              <div className={dash.first}>
                {next ? (
                  <NextVisit visit={next} />
                ) : (
                  <div className={dash.lead}>
                    <div className={dash.leadBody}>
                      <div>
                        <h2 className={dash.date}>
                          <span className={dash.window}>
                            <span data-rise>Nothing booked yet</span>
                          </span>
                        </h2>
                        {last && (
                          <p className={dash.emptyText} data-show>
                            Your last visit was {lastName} on{" "}
                            {formatDateShort(last[0].date)}.
                          </p>
                        )}
                        {again && reward && (
                          <p className={dash.emptyText} data-show>
                            You have ${reward.amount} off waiting. It comes off when you
                            book.
                          </p>
                        )}
                        <div className={dash.emptyActions} data-show>
                          <Link href={again ?? "/book"} className="btn">
                            {again ? "Book the same again" : bookLabel}
                          </Link>
                          {again ? (
                            <Link href="/book">Book something else</Link>
                          ) : (
                            <Link href="/services">See all services</Link>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
              {touchUps.length > 0 && (
                <div className={`${styles.block} ${dash.touchUps}`} data-show>
                  <h2 className={styles.sectionTitle}>
                    {someDue ? "Due for a touch-up" : "When to come back"}
                  </h2>
                  <div className={styles.touchList}>
                    {touchUps.map((t) => (
                      <TouchUpCard key={t.category} touchUp={t} today={today} />
                    ))}
                  </div>
                </div>
              )}

              {later.length > 0 && <ComingUp title="Also coming up" visits={later} />}

              {recent && <CareList visit={recent} when="after" />}
              {next && <CareList visit={next} when="before" />}

              {offers.length > 0 && (
                <div className={styles.block} data-show>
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

              {/* In the app these are under Visits. */}
              <div className={styles.siteOnly}>
                <PastVisits visits={done.slice(0, 10)} />
              </div>
            </div>

            <div className={dash.side}>
              <section className={dash.loyalty} aria-labelledby="loyalty" data-show>
                <h2 id="loyalty" className={dash.loyaltyTitle}>
                  Loyalty card
                  <span className={dash.loyaltyCount}>
                    {status.stamps} of {loyalty.stampsNeeded}
                  </span>
                </h2>
                <LoyaltyStamps
                  stamps={status.stamps}
                  needed={loyalty.stampsNeeded}
                  reward={loyalty.reward}
                  rewardReady={status.rewardReady}
                />
                <p className={dash.loyaltyStatus}>
                  {status.rewardsReady > 1
                    ? `You have ${status.rewardsReady} rewards: $${loyalty.reward} off each of your next ${status.rewardsReady} appointments.`
                    : status.rewardReady
                      ? `Your next appointment is $${loyalty.reward} off.`
                      : `${toGo} more ${toGo === 1 ? "visit" : "visits"} until $${loyalty.reward} off.`}
                </p>
                <p className={dash.loyaltyHint}>
                  {`Every 6th visit is $${loyalty.reward} off. Visits count once they’ve happened, and the reward comes off automatically when you book.`}
                </p>
                {client?.name && first && (
                  <dl className={dash.member}>
                    <div>
                      <dt>Name</dt>
                      <dd>{client.name}</dd>
                    </div>
                    <div>
                      <dt>Client since</dt>
                      <dd>{monthYear(first[0].date)}</dd>
                    </div>
                  </dl>
                )}
              </section>

              {next && again && (
                <div className={dash.again} data-show>
                  <span className={dash.againText}>
                    <span>Same as last time</span>
                    <span>{lastName}</span>
                  </span>
                  <Link href={again} className="btn btn-outline btn-sm">
                    Book again
                  </Link>
                </div>
              )}
            </div>

            <div className={dash.side}>
              {/* In the app this is under More. */}
              {referral > 0 && (
                <div className={styles.siteOnly}>
                  <ReferFriend
                    link={`https://jcbeautylounge.ca/book?friend=${referralCodeFor(client!.id)}`}
                    amount={referral}
                    waiting={thankYousFor(email).length}
                  />
                </div>
              )}
              <InstallApp />
              <NotifyToggle publicKey={pushConfigured() ? pushPublicKey() : ""} />
            </div>
          </div>
        </DashboardOpening>
      </div>
    </section>
  );
}

/* ── Touch-ups ─────────────────────────────────────────────────────── */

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
        : `${span(untilDue)} left`;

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

      <TouchTrack
        progress={progress}
        overdue={overdue}
        label={`${span(sinceLast)} since your last visit, of about ${t.weeks} weeks`}
      />

      <Link
        href={`/book?service=${t.last.service_slug}`}
        aria-label={`Book ${t.last.service_name} again`}
        className={`btn btn-sm btn-block ${untilDue > SOON_DAYS ? "btn-outline" : ""}`}
      >
        Book again
      </Link>
    </article>
  );
}
