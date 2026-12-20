import type { Metadata } from "next";
import Link from "next/link";
import { getClientEmail } from "@/lib/client-auth";
import { findClientByContact, listBookingsForClient } from "@/lib/bookings";
import { loyalty, loyaltyFor } from "@/lib/loyalty";
import {
  formatDateLong,
  formatDateShort,
  formatTime12,
  studioNow,
} from "@/lib/time";
import { InstallApp } from "@/components/install-app";
import { Logo } from "@/components/logo";
import { PageHeader } from "@/components/page-header";
import { SignInForm } from "./sign-in-form";
import { signOut } from "./actions";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Your account",
  robots: { index: false, follow: false },
};

// Personal to whoever is signed in: never cached.
export const dynamic = "force-dynamic";

export default async function AccountPage() {
  const email = await getClientEmail();

  if (!email) {
    return (
      <>
        <PageHeader eyebrow="Your account" title="Your visits & rewards." />
        <section className="section-sm">
          <div className={`container ${styles.signedOut}`}>
            <SignInForm />
            <MoreLinks />
          </div>
        </section>
      </>
    );
  }

  const today = studioNow().date;
  const client = findClientByContact(email);
  const firstName = client?.name.split(" ")[0];
  const status = loyaltyFor(email, today);
  const bookings = listBookingsForClient(email);
  const upcoming = bookings
    .filter((b) => b.date >= today && b.status !== "cancelled")
    .reverse();
  const past = bookings
    .filter((b) => b.date < today && b.status === "confirmed")
    .slice(0, 10);

  const toGo = loyalty.stampsNeeded - status.stamps;

  return (
    <>
      <PageHeader
        eyebrow="Your account"
        title={firstName ? `Hi, ${firstName}.` : "Your account."}
      />

      <section className="section-sm">
        <div className={`container ${styles.layout}`}>
          {/* ── Loyalty card ─────────────────── */}
          <div className={styles.cardColumn}>
            <article
              className={styles.loyaltyCard}
              aria-label="Loyalty card"
            >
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
                    className={`${styles.stamp} ${
                      i < status.stamps ? styles.stampDone : ""
                    }`}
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
              {`Every 6th appointment is $${loyalty.reward} off. A visit counts once it’s happened, and the reward is taken off automatically when you book.`}
            </p>

            <Link href="/book" className="btn btn-block">
              {status.rewardReady
                ? `Book with $${loyalty.reward} off`
                : "Book an appointment"}
            </Link>

            <InstallApp />
          </div>

          {/* ── Appointments ─────────────────── */}
          <div className={styles.visits}>
            <h2 className={styles.visitsTitle}>Coming up</h2>
            {upcoming.length === 0 ? (
              <p className="muted">Nothing booked yet.</p>
            ) : (
              <ul className={styles.visitList}>
                {upcoming.map((b) => (
                  <li key={b.id} className={styles.visit}>
                    <span className={styles.visitMain}>
                      <span className={styles.visitService}>
                        {b.service_name}
                      </span>
                      <span className={styles.visitWhen}>
                        {formatDateLong(b.date)} at{" "}
                        {formatTime12(b.start_minutes)}
                      </span>
                      <a
                        href={`/account/calendar/${b.reference}`}
                        className={styles.calendarLink}
                      >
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
                    </span>
                    <span className={styles.visitSide}>
                      <span className={`badge badge-${b.status}`}>
                        {b.status === "pending" ? "requested" : b.status}
                      </span>
                      <Price price={b.price} discount={b.discount} />
                    </span>
                  </li>
                ))}
              </ul>
            )}

            {past.length > 0 && (
              <>
                <h2 className={styles.visitsTitle}>Past visits</h2>
                <ul className={styles.visitList}>
                  {past.map((b) => (
                    <li key={b.id} className={styles.visit}>
                      <span className={styles.visitMain}>
                        <span className={styles.visitService}>
                          {b.service_name}
                        </span>
                        <span className={styles.visitWhen}>
                          {formatDateShort(b.date)}
                        </span>
                      </span>
                      <span className={styles.visitSide}>
                        <Price price={b.price} discount={b.discount} />
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            )}

            <h2 className={styles.visitsTitle}>More</h2>
            <MoreLinks />

            <form action={signOut} className={styles.signOut}>
              <button type="submit" className="btn btn-ghost btn-sm">
                Sign out
              </button>
            </form>
          </div>
        </div>
      </section>
    </>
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

const MORE = [
  { href: "/info", label: "Before & aftercare, policies" },
  { href: "/faq", label: "Questions" },
  { href: "/gallery", label: "Gallery" },
  { href: "/about", label: "About Japman" },
  { href: "/contact", label: "Contact" },
];

/** Everything the footer links to, for the app, which has no footer. */
function MoreLinks() {
  return (
    <ul className={styles.moreList}>
      {MORE.map((item) => (
        <li key={item.href}>
          <Link href={item.href} className={styles.moreLink}>
            {item.label}
            <svg
              viewBox="0 0 24 24"
              width="18"
              height="18"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m9 6 6 6-6 6" />
            </svg>
          </Link>
        </li>
      ))}
    </ul>
  );
}
