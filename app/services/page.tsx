import type { Metadata } from "next";
import Link from "next/link";
import { CategoryIcon } from "@/components/motifs";
import {
  about,
  comingSoon,
  deposit,
  howItWorks,
  serviceCategories as allCategories,
} from "@/lib/content";
import { getBusiness, offeredServices } from "@/lib/site-content";
import { formatDuration } from "@/lib/time";
import { PageHeader } from "@/components/page-header";
import { SectionNav } from "@/components/section-nav";
import { ServiceQuiz } from "./service-quiz";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Services & Prices",
  description:
    "Brow lamination, sculpting, tinting, Korean lash lifts, microneedling and nano infusion from a certified Vancouver esthetician. Full service list with prices and appointment lengths.",
};

export default function ServicesPage() {
  const services = offeredServices();
  // A kind of service she has hidden all of drops out altogether.
  const serviceCategories = allCategories.filter((c) =>
    services.some((s) => s.category === c.id),
  );

  return (
    <>
      <PageHeader title="Services & price list.">
        <Link href="/book" className="btn">
          {/* Shorter on phones, where the two sit side by side. */}
          <span className="label-long">Book an Appointment</span>
          <span className="label-short">Book Now</span>
        </Link>
        <ServiceQuiz categories={serviceCategories} services={services} />
      </PageHeader>

      <section className="section-sm">
        <div className="container">
          <div className={styles.layout}>
            <SectionNav
              label="Service categories"
              groups={serviceCategories.map(({ id, label }) => ({
                id,
                label,
                icon: <CategoryIcon category={id} size={20} />,
              }))}
            />

            <div className={styles.list}>
              {serviceCategories.map((category) => {
                const cert = about.certifications.find(
                  (c) => c.category === category.id,
                );
                return (
                  <section
                    key={category.id}
                    id={category.id}
                    className={styles.group}
                    aria-labelledby={`${category.id}-title`}
                  >
                    <h2
                      id={`${category.id}-title`}
                      className={styles.groupTitle}
                    >
                      <CategoryIcon category={category.id} size={34} />
                      {category.label}
                    </h2>
                    {cert && (
                      <p className={styles.certified}>
                        Certified in {cert.short}, {cert.issuer}.{" "}
                        <Link href="/about#certifications">
                          See certificate
                        </Link>
                        {" · "}
                        {category.id === "skin" ? (
                          <>
                            <Link href="/faq#microneedling">
                              Microneedling FAQ
                            </Link>
                            {" · "}
                            <Link href="/faq#nano-infusion">
                              Nano infusion FAQ
                            </Link>
                          </>
                        ) : (
                          <Link href={`/faq#${category.id}`}>
                            {category.label} FAQ
                          </Link>
                        )}
                      </p>
                    )}
                    {services
                      .filter((service) => service.category === category.id)
                      .map((service) => (
                        <article
                          key={service.slug}
                          id={service.slug}
                          className={`${styles.row} ${
                            service.popular ? styles.rowPopular : ""
                          }`}
                        >
                          <div>
                            <div className={styles.head}>
                              <h3 className={styles.name}>{service.name}</h3>
                              {service.popular && (
                                <span className={styles.flag}>Most Booked</span>
                              )}
                            </div>
                            <p className={styles.summary}>{service.summary}</p>
                            <div className={styles.links}>
                              {/* Native disclosure: no script, works with
                                  keyboard and screen readers. */}
                              <details className={styles.more}>
                                <summary className={styles.moreToggle}>
                                  More details
                                  <svg
                                    viewBox="0 0 24 24"
                                    width="16"
                                    height="16"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.5"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    aria-hidden="true"
                                  >
                                    <path d="m6 9 6 6 6-6" />
                                  </svg>
                                </summary>
                                <ul className={styles.details}>
                                  {service.details.map((detail) => (
                                    <li key={detail}>{detail}</li>
                                  ))}
                                </ul>
                              </details>
                              {howItWorks[service.slug] && (
                                <Link
                                  href={howItWorks[service.slug]}
                                  className={styles.how}
                                  aria-label={`How it works: ${service.name}`}
                                >
                                  How it works
                                </Link>
                              )}
                            </div>
                          </div>

                          <div className={styles.aside}>
                            <span className={styles.price}>
                              ${service.price}
                            </span>
                            <span className={styles.duration}>
                              {formatDuration(service.durationMinutes)}
                            </span>
                            <Link
                              href={`/book?service=${service.slug}`}
                              className="btn btn-outline btn-sm"
                              aria-label={`Book ${service.name}`}
                            >
                              Book
                            </Link>
                          </div>
                        </article>
                      ))}
                  </section>
                );
              })}

              {/* No price, no length, nothing to click: it isn't bookable yet. */}
              {comingSoon.map((item) => (
                <article
                  key={item.name}
                  className={`${styles.row} ${styles.rowSoon}`}
                >
                  <div>
                    <div className={styles.head}>
                      <h2 className={styles.name}>{item.name}</h2>
                      <span className={`${styles.flag} ${styles.flagSoon}`}>
                        Coming Soon
                      </span>
                    </div>
                    <p className={styles.summary}>{item.summary}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>

          <div className={`notice notice-warn ${styles.note}`}>
            <strong>Booking a deposit:</strong> a non-refundable $
            {deposit.amount} deposit secures your appointment. Pay by e-transfer
            to <strong>{getBusiness().payTo}</strong>, or by cash before you
            leave. Full <Link href="/info#policies">booking policies</Link> are
            worth a read before you book.
          </div>
        </div>
      </section>
    </>
  );
}
