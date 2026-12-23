import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { findClientByContact } from "@/lib/bookings";
import { getClientEmail } from "@/lib/client-auth";
import { referralAmount, referralCodeFor, thankYousFor } from "@/lib/referrals";
import { ClientNavRefresh } from "@/components/client-nav-refresh";
import { BackToMore } from "../back-to-more";
import { ReferFriend } from "../refer-friend";
import styles from "../page.module.css";

export const metadata: Metadata = {
  title: "Refer a friend",
  robots: { index: false, follow: false },
};

// Personal to whoever is signed in: never cached.
export const dynamic = "force-dynamic";

/** Refer a friend, from the sidebar. On a phone it's at the top of More. */
export default async function ReferPage() {
  const email = await getClientEmail();
  const client = email ? findClientByContact(email) : null;
  const amount = referralAmount();
  if (!email || !client || amount <= 0) redirect("/account");

  return (
    <section className={styles.page}>
      <ClientNavRefresh account={`${email} ${client.name}`} />
      <div className="container">
        <header className={styles.head}>
          <div>
            <BackToMore />
            <h1 className={styles.hello}>Refer a friend</h1>
          </div>
        </header>
        <div className={styles.details}>
          <ReferFriend
            heading={false}
            link={`https://jcbeautylounge.ca/book?friend=${referralCodeFor(client.id)}`}
            amount={amount}
            waiting={thankYousFor(email).length}
          />
        </div>
      </div>
    </section>
  );
}
