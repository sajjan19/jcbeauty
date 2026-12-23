import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { listBookingsForClient } from "@/lib/bookings";
import { getClientEmail } from "@/lib/client-auth";
import { ClientNavRefresh } from "@/components/client-nav-refresh";
import { ComingUp, PastVisits, splitVisits } from "../visit-lists";
import styles from "../page.module.css";

export const metadata: Metadata = {
  title: "Your visits",
  robots: { index: false, follow: false },
};

// Personal to whoever is signed in: never cached.
export const dynamic = "force-dynamic";

/** The app's Visits tab: every appointment still to come, and every one been. */
export default async function VisitsPage() {
  const email = await getClientEmail();
  if (!email) redirect("/account");

  const { upcoming, done } = splitVisits(listBookingsForClient(email));

  return (
    <section className={styles.page}>
      <ClientNavRefresh account={email} />
      <div className="container">
        <header className={styles.head}>
          <h1 className={styles.hello}>Visits</h1>
        </header>
        <div className={styles.details}>
          {upcoming.length > 0 ? (
            <ComingUp title="Coming up" visits={upcoming} />
          ) : (
            <div>
              <h2 className={styles.sectionTitle}>Coming up</h2>
              <p className={styles.careFor}>
                {done.length > 0
                  ? "Nothing booked yet."
                  : "Nothing booked yet. Your appointments will show here."}
              </p>
              <Link href="/book" className="btn btn-sm">
                Book an appointment
              </Link>
            </div>
          )}
          <PastVisits visits={done} />
        </div>
      </div>
    </section>
  );
}
