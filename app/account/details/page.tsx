import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { findClientByContact } from "@/lib/bookings";
import { getClientEmail } from "@/lib/client-auth";
import { getCare } from "@/lib/client-details";
import { pushConfigured, pushPublicKey } from "@/lib/push";
import { ClientNavRefresh } from "@/components/client-nav-refresh";
import { NotifyToggle } from "@/components/notify-toggle";
import { BackToMore } from "../back-to-more";
import { CareForm, DetailsForm } from "./details-form";
import styles from "../page.module.css";

export const metadata: Metadata = {
  title: "Your details",
  robots: { index: false, follow: false },
};

// Personal to whoever is signed in: never cached.
export const dynamic = "force-dynamic";

/** Who they are, theirs to edit. Under More in the app; the website's account
 * page links here too. */
export default async function DetailsPage() {
  const email = await getClientEmail();
  if (!email) redirect("/account");

  const client = findClientByContact(email);
  const care = getCare(email);

  return (
    <section className={styles.page}>
      <ClientNavRefresh account={`${email} ${client?.name}`} />
      <div className="container">
        <header className={styles.head}>
          <div>
            <BackToMore />
            <h1 className={styles.hello}>Your details</h1>
          </div>
        </header>
        <div className={styles.details}>
          <div>
            <h2 className={styles.sectionTitle}>Name and contact</h2>
            <DetailsForm
              name={client?.name ?? ""}
              phone={client?.phone ?? ""}
              email={email}
            />
          </div>

          <div id="care" className={styles.anchor}>
            <h2 className={styles.sectionTitle}>Allergies and preferences</h2>
            <p className={styles.careFor}>
              Save it once and Japman sees it at every visit.
            </p>
            <CareForm key={email} allergies={care.allergies} preferences={care.preferences} />
          </div>

          <NotifyToggle publicKey={pushConfigured() ? pushPublicKey() : ""} />
        </div>
      </div>
    </section>
  );
}
