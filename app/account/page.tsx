import type { Metadata } from "next";
import Link from "next/link";
import { getClientEmail } from "@/lib/client-auth";
import { PageHeader } from "@/components/page-header";
import { SignInForm } from "./sign-in-form";
import { SignedIn } from "./signed-in";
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

  return <SignedIn email={email} more={<MoreLinks />} />;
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
