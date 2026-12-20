import Link from "next/link";
import { business, dayNames, mapsUrl, phoneHref } from "@/lib/content";
import { getHours } from "@/lib/hours";
import { formatTime12, parseTime } from "@/lib/time";
import {
  EmailIcon,
  InstagramIcon,
  LocationIcon,
  PhoneIcon,
} from "./icons";
import { Logo } from "./logo";
import styles from "./site-footer.module.css";

export function SiteFooter() {
  const hours = getHours();
  const year = new Date().getFullYear();
  const telHref = phoneHref();
  const hasEmail = !business.email.startsWith("TODO");

  return (
    <footer className={`site-chrome ${styles.footer}`}>
      <div className="container">
        <div className={styles.brand}>
          <Link href="/" className={styles.brandLink}>
            <Logo size={52} />
            <span className={styles.brandName}>{business.artist}</span>
          </Link>
          <p className={styles.brandLine}>{business.footerLine}</p>
        </div>

        <div className={styles.grid}>
          <div>
            <p className={styles.colTitle}>Contact</p>
            <ul className={styles.list}>
              {business.phone && telHref && (
                <li>
                  <a href={telHref} className={`${styles.handle} ${styles.phone}`}>
                    <PhoneIcon />
                    {business.phone}
                  </a>
                </li>
              )}
              {hasEmail && (
                <li>
                  <a
                    className={`${styles.wrap} ${styles.handle} ${styles.email}`}
                    href={`mailto:${business.email}`}
                  >
                    <EmailIcon />
                    {business.email}
                  </a>
                </li>
              )}
              <li>
                <a
                  href={business.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.handle}
                >
                  <InstagramIcon brand />@{business.instagram}
                </a>
              </li>
              <li>
                {business.showAddress ? (
                  <a
                    className={`${styles.wrap} ${styles.handle} ${styles.location}`}
                    href={mapsUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <LocationIcon />
                    {business.street}, {business.city}
                  </a>
                ) : (
                  /* No map link: there's nowhere specific to send them yet. */
                  <span className={`${styles.wrap} ${styles.handle} ${styles.location}`}>
                    <LocationIcon />
                    {business.area}
                  </span>
                )}
              </li>
            </ul>
          </div>

          <div>
            <p className={styles.colTitle}>Explore</p>
            <ul className={styles.list}>
              <li>
                <Link href="/about">About Japman</Link>
              </li>
              <li>
                <Link href="/services">Services &amp; Prices</Link>
              </li>
              <li>
                <Link href="/gallery">Gallery</Link>
              </li>
              <li>
                <Link href="/info">Before &amp; Aftercare</Link>
              </li>
              <li>
                <Link href="/faq">FAQ</Link>
              </li>
              <li>
                <Link href="/book">Book an Appointment</Link>
              </li>
              <li>
                <Link href="/contact">Contact</Link>
              </li>
            </ul>
          </div>

          <div>
            <p className={styles.colTitle}>Hours</p>
            <ul className={styles.list}>
              {[0, 1, 2, 3, 4, 5, 6].map((day) => {
                const h = hours[day];
                return (
                  <li key={day} className={styles.hoursRow}>
                    <strong>{dayNames[day]}</strong>
                    {h ? (
                      <span>
                        {formatTime12(parseTime(h.open))} to{" "}
                        {formatTime12(parseTime(h.close))}
                      </span>
                    ) : (
                      <span className={styles.closed}>Closed</span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        <div className={styles.bottom}>
          <span>
            © {year} {business.name}. All rights reserved.
          </span>
          {/* The handle moved up into Contact, so it isn't said twice. */}
          <span>{business.tagline}</span>
        </div>
      </div>
    </footer>
  );
}
