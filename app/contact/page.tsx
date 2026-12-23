import type { Metadata } from "next";
import Link from "next/link";
import { LineIcon, PolicyIcon } from "@/components/motifs";
import { EmailIcon, InstagramIcon, LocationIcon, PhoneIcon } from "@/components/icons";
import {
  business as details,
  mapEmbedUrl,
  mapsUrl,
  phoneHref,
} from "@/lib/content";
import { getBusiness } from "@/lib/site-content";
import { groupedHours } from "@/lib/hours";
import { formatTime12, parseTime } from "@/lib/time";
import { PageHeader } from "@/components/page-header";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Contact",
  description: `Get in touch with ${details.artist}, an esthetician in ${details.city}.`,
};

export default function ContactPage() {
  const business = getBusiness();
  const hasEmail = !business.email.startsWith("TODO");
  const telHref = phoneHref(business.phone);

  return (
    <>
      <PageHeader
        title="Get in touch."
      >
        <Link href="/book" className="btn">
          Book an Appointment
        </Link>
      </PageHeader>

      <section className="section-sm">
        <div className="container">
          <div className={styles.grid}>
            <div className={styles.column}>
              <ul className={styles.cards}>
                <li>
                  <a
                    href={business.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.card}
                  >
                    <span className={`${styles.cardLabel} ${styles.labelWithIcon}`}>
                        <InstagramIcon size={13} brand gradientId="contact-instagram-gradient" />
                        Instagram
                      </span>
                    <span className={styles.cardBody}>
                      <span className={styles.cardValue}>
                        @{business.instagram}
                      </span>
                    </span>
                    <span className={styles.cardGo} aria-hidden>
                      ↗
                    </span>
                  </a>
                </li>

                {hasEmail && (
                  <li>
                    <a
                      href={`mailto:${business.email}`}
                      className={styles.card}
                    >
                      <span className={`${styles.cardLabel} ${styles.labelWithIcon} ${styles.email}`}>
                          <EmailIcon size={13} />
                          Email
                        </span>
                      <span className={styles.cardBody}>
                        <span className={styles.cardValue}>
                          {business.email}
                        </span>
                      </span>
                      <span className={styles.cardGo} aria-hidden>
                        ›
                      </span>
                    </a>
                  </li>
                )}

                {business.phone && telHref && (
                  <li>
                    <a href={telHref} className={styles.card}>
                      <span className={`${styles.cardLabel} ${styles.labelWithIcon} ${styles.phone}`}>
                          <PhoneIcon size={13} />
                          Phone
                        </span>
                      <span className={styles.cardBody}>
                        <span className={styles.cardValue}>
                          {business.phone}
                        </span>
                      </span>
                      <span className={styles.cardGo} aria-hidden>
                        ›
                      </span>
                    </a>
                  </li>
                )}

                {/* With the address public the map carries it, so there's no
                    separate Studio row. Hidden addresses still need one. */}
                {!business.showAddress && (
                  <li>
                    <div className={styles.card}>
                      <span className={`${styles.cardLabel} ${styles.labelWithIcon} ${styles.location}`}>
                          <LocationIcon size={13} />
                          Studio
                        </span>
                      <span className={styles.cardBody}>
                        <span className={styles.cardValue}>
                          {business.area}
                        </span>
                        <span className={styles.cardNote}>
                          {business.addressNote}
                        </span>
                      </span>
                      <span />
                    </div>
                  </li>
                )}
              </ul>

              {business.showAddress && (
                <div className={styles.mapBlock}>
                  <div className={styles.mapHead}>
                    <div>
                      <span className={styles.labelWithIcon}>
                        <LineIcon name="pin" size={22} />
                        Studio
                      </span>
                      <p className={styles.mapTitle}>{business.street}</p>
                      <p className={styles.mapSub}>{business.city}</p>
                    </div>
                    <a
                      href={mapsUrl()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-outline btn-sm"
                    >
                      Directions
                    </a>
                  </div>

                  <div className={styles.mapFrame}>
                    <iframe
                      src={mapEmbedUrl()}
                      title={`Map showing ${business.address}`}
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                      allowFullScreen
                    />
                  </div>
                </div>
              )}
            </div>

            <aside className={styles.hoursPanel}>
              <h2 className={`${styles.labelWithIcon} ${styles.hoursTitle}`}>
                <PolicyIcon kind="late" size={22} />
                Studio hours
              </h2>
              <ul className={styles.hoursList}>
                {groupedHours().map(({ label, hours: h }) => (
                  <li key={label} className={styles.hoursRow}>
                    <span className={styles.dayName}>{label}</span>
                    {h ? (
                      <span>
                        {formatTime12(parseTime(h.open))} to{" "}
                        {formatTime12(parseTime(h.close))}
                      </span>
                    ) : (
                      <span className={styles.closed}>Closed</span>
                    )}
                  </li>
                ))}
              </ul>
              <p className={`hint ${styles.hoursNote}`}>
                Appointments are by booking only.
              </p>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
