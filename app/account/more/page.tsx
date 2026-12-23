import type { Metadata } from "next";
import Link from "next/link";
import { findClientByContact } from "@/lib/bookings";
import { getClientEmail } from "@/lib/client-auth";
import { referralAmount, referralCodeFor, thankYousFor } from "@/lib/referrals";
import { ACCOUNT_MENU, MENU, PERSON } from "@/components/client-menu";
import { ClientNavRefresh } from "@/components/client-nav-refresh";
import { signOut } from "../actions";
import { ReferFriend } from "../refer-friend";
import styles from "../page.module.css";
import more from "./more.module.css";

export const metadata: Metadata = {
  title: "More",
  robots: { index: false, follow: false },
};

// Differs for whoever is signed in: never cached.
export const dynamic = "force-dynamic";

/**
 * The app's More tab on a phone: what doesn't need a tab of its own. A computer
 * lists the same in the sidebar. Works signed out.
 */
export default async function MorePage() {
  const email = await getClientEmail();
  const client = email ? findClientByContact(email) : null;
  const amount = client ? referralAmount() : 0;

  const you = email
    ? ACCOUNT_MENU
    : [{ href: "/account", label: "Sign in", hint: "See your visits and loyalty card", icon: PERSON }];

  return (
    <section className={styles.page}>
      <ClientNavRefresh account={`${email} ${client?.name}`} />
      <div className="container">
        <header className={styles.head}>
          <h1 className={styles.hello}>More</h1>
        </header>
        <div className={styles.details}>
          {email && client && amount > 0 && (
            <ReferFriend
              link={`https://jcbeautylounge.ca/book?friend=${referralCodeFor(client.id)}`}
              amount={amount}
              waiting={thankYousFor(email).length}
            />
          )}

          {[{ title: "You", items: you }, ...MENU].map((group) => (
            <section key={group.title}>
              <h2 className={styles.sectionTitle}>{group.title}</h2>
              <ul className={more.list}>
                {group.items.map((row) => (
                  <li key={row.href}>
                    <Link href={row.href} className={more.row}>
                      {row.icon}
                      <span className={more.text}>
                        <span className={more.label}>{row.label}</span>
                        <span className={more.hint}>{row.hint}</span>
                      </span>
                      <svg
                        className={more.chevron}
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
            </section>
          ))}

          {email && (
            <form action={signOut}>
              <button type="submit" className="btn btn-outline">
                Sign out
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
