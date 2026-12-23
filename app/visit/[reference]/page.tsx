import type { Metadata } from "next";
import { getBookingByReference } from "@/lib/bookings";
import { getBusiness } from "@/lib/site-content";
import { formatDateLong, formatTime12 } from "@/lib/time";
import { isValidVisitSignature } from "@/lib/visit-link";
import { PageHeader } from "@/components/page-header";
import { confirmVisit } from "./actions";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Your appointment",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

/**
 * Where "Yes, I'll be there" in a reminder email lands. Opening the page
 * changes nothing (mail scanners open links on their own); the button does.
 */
export default async function VisitPage({
  params,
  searchParams,
}: {
  params: Promise<{ reference: string }>;
  searchParams: Promise<{ s?: string; done?: string }>;
}) {
  const { reference } = await params;
  const { s = "", done } = await searchParams;
  const booking = getBookingByReference(reference);
  const valid = Boolean(booking) && isValidVisitSignature(reference, s);

  const business = getBusiness();
  const contact = business.phone
    ? `Call or text ${business.phone}`
    : `Message @${business.instagram} on Instagram`;

  if (!valid || !booking || booking.status !== "confirmed") {
    return (
      <>
        <PageHeader eyebrow="Your appointment" title="Link not found." />
        <section className="section-sm">
          <div className={`container ${styles.card}`}>
            <p>
              This link has expired or the appointment has changed. {contact}{" "}
              and I&apos;ll sort it out.
            </p>
          </div>
        </section>
      </>
    );
  }

  const when = `${formatDateLong(booking.date)} at ${formatTime12(booking.start_minutes)}`;
  const confirmed = done === "1" || booking.client_confirmed_at !== null;

  return (
    <>
      <PageHeader
        eyebrow="Your appointment"
        title={confirmed ? "Thank you. See you then." : "See you soon?"}
      />
      <section className="section-sm">
        <div className={`container ${styles.card}`}>
          <p className={styles.service}>{booking.service_name}</p>
          <p className={styles.when}>{when}</p>
          <p className={styles.where}>
            {business.address}
            <br />
            {business.arrival}
          </p>

          {confirmed ? (
            <p className={styles.done}>You&apos;ve confirmed. Thanks for letting me know.</p>
          ) : (
            <form action={confirmVisit.bind(null, reference, s)}>
              <button type="submit" className="btn btn-block">
                Yes, I&apos;ll be there
              </button>
            </form>
          )}

          <p className={styles.change}>
            Can&apos;t make it? {contact} as soon as you can.
          </p>
        </div>
      </section>
    </>
  );
}
