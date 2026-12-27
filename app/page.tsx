import Image from "next/image";
import Link from "next/link";
import { CategoryIcon, LineIcon } from "@/components/motifs";
import { HeroTitle } from "@/components/hero-title";
import { FitHeading } from "@/components/fit-heading";
import {
  about,
  business,
  home,
  serviceCategories,
} from "@/lib/content";
import { getGallery, offeredServices } from "@/lib/site-content";
import { formatDuration } from "@/lib/time";
import { LogoLockup } from "@/components/logo";
import { GalleryGrid } from "@/components/gallery-grid";
import styles from "./page.module.css";
import { ScrollReveal } from "@/components/scroll-reveal";

export default function HomePage() {
  const services = offeredServices();
  // One card per kind of service, so the home page shows the range: the
  // most booked in each category if one is flagged, otherwise the first.
  const showcase = serviceCategories
    .map((category) => {
      const inCategory = services.filter((s) => s.category === category.id);
      return inCategory.find((s) => s.popular) ?? inCategory[0];
    })
    .filter(Boolean);
  const fromPrice = Math.min(...services.map((s) => s.price));

  // The scroll story under the hero, using this service's gallery pair.
  const shown = services.find((s) => s.slug === "brow-sculpt-tint");
  const pair = getGallery().find((g) => g.src.includes("brow-sculpt-tint"))?.pair;

  return (
    <>
      {/* ── Hero ─────────────────────────────── */}
      <section className={styles.hero}>
        {/*
         * Full-bleed photo behind the text: object-fit cover is the same as
         * background-size: cover, but goes through next/image so phones get
         * a smaller, optimised file. The overlay fades the left side to
         * cream so the text stays readable over the photo.
         *
         * Desktop only: phones get the inline photo further down instead.
         * The sizes hint means each device only downloads a tiny copy of
         * the version it hides.
         */}
        {home.photo && (
          <div className={styles.heroBg} aria-hidden>
            <Image
              src={home.photo}
              alt=""
              fill
              sizes="(max-width: 1023px) 1px, 100vw"
              className={styles.heroBgImg}
              priority
            />
            <div className={styles.heroOverlay} />
          </div>
        )}
        <div className="container">
          <div className={styles.heroGrid}>
            <div className={styles.heroCopy}>
              <div className={styles.heroTop}>
                <HeroTitle className={styles.heroTitle} />
                <p className={`lede ${styles.heroLede}`}>{business.intro}</p>
              </div>

              {/*
               * Phones: this photo fills the screen, with heroTop over its
               * top and heroBottom (certificates and buttons) over its foot.
               */}
              {home.photo && (
                <div className={styles.heroPhotoInline}>
                  {/* Shorter than the box, so the photo is less zoomed in. */}
                  <div className={styles.heroPhotoFrame}>
                    <Image
                      src={home.photo}
                      alt={home.photoAlt}
                      fill
                      sizes="(max-width: 1023px) 100vw, 1px"
                      className={styles.heroPhotoInlineImg}
                      priority
                    />
                  </div>
                </div>
              )}

              <div className={styles.heroBottom}>
                <div className={styles.heroActions}>
                  <Link href="/book" className="btn">
                    {/* Shorter on phones, where the buttons sit side by side. */}
                    <span className={styles.labelLong}>
                      Book an Appointment
                    </span>
                    <span className={styles.labelShort}>Book Now</span>
                  </Link>
                  <Link href="/services" className="btn btn-outline">
                    View Prices
                  </Link>
                </div>

                {/* On phones this moves above the buttons, on the photo. */}
                {about.certifications.length > 0 && (
                  <p className={styles.heroCertified}>
                    Certified in{" "}
                    {about.certifications
                      .map((c) => c.short)
                      .join(", ")
                      .replace(/, ([^,]*)$/, " and $1")}
                    . <Link href="/about#certifications">See certificates</Link>
                  </p>
                )}
              </div>

              <div className={styles.heroMeta}>
                <div className={styles.metaItem}>
                  <span className={styles.metaValue}>${fromPrice}+</span>
                  <span className={styles.metaLabel}>Services from</span>
                </div>
                <div className={styles.metaItem}>
                  <span className={styles.metaValue}>{services.length}</span>
                  <span className={styles.metaLabel}>Treatments</span>
                </div>
                <div className={styles.metaItem}>
                  <span className={styles.metaValue}>
                    {/* ", BC" drops on phones so all three stats fit in a row. */}
                    {business.city.split(",")[0]}
                    <span className={styles.metaRegion}>
                      {business.city.slice(business.city.split(",")[0].length)}
                    </span>
                  </span>
                  <span className={styles.metaLabel}>Private studio</span>
                </div>
              </div>
            </div>

            {!home.photo && (
              <div className={styles.heroArt}>
                <LogoLockup size={220} />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ── Before to after, by scrolling ────── */}
      {shown && pair && (
        <ScrollReveal
          before={pair.before}
          after={pair.after}
          service={shown}
          price={shown.price}
          length={formatDuration(shown.durationMinutes)}
        />
      )}

      {/* ── Services ─────────────────────────── */}
      <section className="section">
        <div className="container">
          <div className={styles.sectionHead}>
            <div className={styles.sectionHeadText}>
              <FitHeading>Skin, brows & lashes.</FitHeading>
            </div>
          </div>

          <div className={styles.services}>
            {showcase.map((service) => (
              <div key={service.slug} className={styles.serviceCard}>
                {service.popular && (
                  <span className={styles.popularFlag}>Most Booked</span>
                )}
                <div className={styles.serviceTop}>
                  <span className={styles.serviceTitle}>
                    <CategoryIcon
                      category={service.category}
                      size={24}
                      className={styles.serviceIcon}
                    />
                    {/* Its tap area covers the whole card, under Book. */}
                    <Link
                      href={`/services#${service.slug}`}
                      className={styles.serviceName}
                    >
                      {service.name}
                    </Link>
                  </span>
                </div>
                <p className={styles.serviceSummary}>{service.summary}</p>
                {/* The price lives down here so the name gets the full width
                    and stays on one line. */}
                <div className={styles.serviceFoot}>
                  <span className={styles.servicePrice}>${service.price}</span>
                  <span className={styles.serviceLength}>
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
              </div>
            ))}
          </div>

          <div className={styles.sectionFoot}>
            <Link href="/services" className="btn btn-outline">
              All Services
            </Link>
          </div>
        </div>
      </section>

      {/* ── Process ──────────────────────────── */}
      <section className={`section ${styles.process}`}>
        <div className="container">
          <div className={styles.sectionHead}>
            <div className={styles.sectionHeadText}>
              <FitHeading>Every appointment, start to finish.</FitHeading>
            </div>
          </div>

          <div className={styles.steps}>
            <div>
              <span className={styles.stepNumber}>01</span>
              <h3 className={styles.stepTitle}>Consultation</h3>
              <p className={styles.stepBody}>
                We talk about what you want and what your skin, brows or lashes
                can take.
              </p>
            </div>
            <div>
              <span className={styles.stepNumber}>02</span>
              <h3 className={styles.stepTitle}>A plan for you</h3>
              <p className={styles.stepBody}>
                I map your brows to your face, or assess your skin, before we
                start.
              </p>
            </div>
            <div>
              <span className={styles.stepNumber}>03</span>
              <h3 className={styles.stepTitle}>The service</h3>
              <p className={styles.stepBody}>
                You&apos;re the only client in the studio, so there&apos;s no
                rush.
              </p>
            </div>
            <div>
              <span className={styles.stepNumber}>04</span>
              <h3 className={styles.stepTitle}>Aftercare</h3>
              <p className={styles.stepBody}>
                I&apos;ll tell you how to look after your results so they last.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Gallery ──────────────────────────── */}
      <section className="section">
        <div className="container">
          <div className={styles.sectionHead}>
            <div className={styles.sectionHeadText}>
              <FitHeading>Before & after.</FitHeading>
            </div>
          </div>

          {/* Same tiles as the gallery page, so a paired one opens the
              before and after slider here too. */}
          <GalleryGrid
            items={getGallery().slice(0, 4)}
            className={styles.galleryStrip}
          />

          <div className={styles.sectionFoot}>
            <Link href="/gallery" className="btn btn-outline">
              Full Gallery
            </Link>
          </div>
        </div>
      </section>

      {/* ── Closing CTA ──────────────────────── */}
      <section className={styles.cta}>
        <div className="container">
          <div className={styles.ctaPanel}>
            {/* A faint brow-and-eye drawing behind the text. */}
            <LineIcon
              name="browAndEye"
              size={340}
              large
              className={styles.ctaArt}
            />
            <FitHeading className={styles.ctaTitle}>
              Ready when you are.
            </FitHeading>
            <p className={styles.ctaBody}>
              Pick your service, choose a time that works and I&apos;ll confirm
              your appointment.
              <br />
              New clients welcome.
            </p>
            <Link href="/book" className={`btn ${styles.ctaBtn}`}>
              Book an Appointment
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
