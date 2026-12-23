import type { Metadata } from "next";
import { getClientEmail } from "@/lib/client-auth";
import { ClientNavRefresh } from "@/components/client-nav-refresh";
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
        <ClientNavRefresh account="" />
        <PageHeader title="Your visits & rewards." />
        <section className="section-sm">
          <div className={`container ${styles.signedOut}`}>
            <SignInForm />
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      <ClientNavRefresh account={email} />
      <SignedIn email={email} />
    </>
  );
}
