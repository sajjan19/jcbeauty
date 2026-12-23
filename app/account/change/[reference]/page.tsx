import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { firstBookableDate, lastBookableDate } from "@/lib/bookings";
import { isLateChange, openRequestFor, ownUpcomingVisit } from "@/lib/change-requests";
import { getClientEmail } from "@/lib/client-auth";
import { deposit } from "@/lib/content";
import { mergeVisit } from "@/lib/visits";
import { DateTile, TimeRange, weekday } from "../../bits";
import { RequestLine } from "../../next-visit";
import styles from "../../page.module.css";
import { ChangeForm } from "./change-form";

export const metadata: Metadata = {
  title: "Change or cancel",
  robots: { index: false, follow: false },
};

// Personal to whoever is signed in: never cached.
export const dynamic = "force-dynamic";

/** Asking Japman to move or cancel one of their own appointments. */
export default async function ChangePage({
  params,
}: {
  params: Promise<{ reference: string }>;
}) {
  const email = await getClientEmail();
  const { reference } = await params;
  // Someone else's, or gone: the same as one that doesn't exist.
  const visit = email ? ownUpcomingVisit(reference, email) : null;
  if (!visit) redirect("/account");

  const b = mergeVisit(visit);
  const amount = deposit.amount * visit.length;
  const late = isLateChange(b);

  return (
    <section className={styles.page}>
      <div className="container">
        <header className={styles.head}>
          <h1 className={styles.hello}>Change or cancel</h1>
        </header>
        <div className={styles.details}>
          <div className={styles.nextCard}>
            <DateTile date={b.date} large />
            <div className={styles.nextMain}>
              <span className={styles.nextService}>{b.service_name}</span>
              <span className={styles.nextWhen}>
                {weekday(b.date)}, <TimeRange booking={b} />
              </span>
            </div>
          </div>
          <RequestLine visit={visit} />
          <p className={`notice ${late ? "notice-warn" : ""} ${styles.rule}`}>
            {late
              ? `Your appointment is less than 24 hours away, so changing or cancelling now means the $${amount} deposit is forfeited.`
              : `With at least 24 hours' notice you can move your appointment. With less, the $${amount} deposit is forfeited. The deposit isn't refunded if you cancel.`}
          </p>
          <ChangeForm
            reference={b.reference}
            minDate={firstBookableDate()}
            maxDate={lastBookableDate()}
            replacing={openRequestFor(visit) !== null}
          />
          <Link href="/account" className={styles.quietLink}>
            Leave it as it is
          </Link>
        </div>
      </div>
    </section>
  );
}
