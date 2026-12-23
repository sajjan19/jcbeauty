import Link from "next/link";
import { notFound } from "next/navigation";
import type { ServiceCategory } from "@/lib/content";
import { offeredServices } from "@/lib/site-content";
import { formatDuration } from "@/lib/time";
import { PageHeader } from "@/components/page-header";
import styles from "./treatment-page.module.css";

/** The page around a treatment's story: heading, then prices and booking. */
export function TreatmentPage({
  title,
  category,
  pricesLabel,
  slugs,
  more = { href: "/gallery", label: "See more before and afters" },
  children,
}: {
  title: string;
  category: ServiceCategory;
  pricesLabel: string;
  /** The services it covers. The heading's Book button takes the first. */
  slugs: string[];
  /** Where to read or see more. */
  more?: { href: string; label: string };
  children: React.ReactNode;
}) {
  const options = offeredServices().filter((s) => slugs.includes(s.slug));
  if (options.length === 0) notFound();

  return (
    <>
      <PageHeader title={title}>
        <Link href={`/book?service=${options[0].slug}`} className="btn">
          Book
        </Link>
        <Link href={`/services#${category}`} className="btn btn-outline">
          {pricesLabel}
        </Link>
      </PageHeader>

      <section className="section-sm">
        <div className="container">
          {children}

          <div className={styles.end}>
            {options.map((s) => {
              return (
                <div key={s.slug} className={styles.option}>
                  <h2 className={styles.optionName}>{s.name}</h2>
                  <p className={styles.optionMeta}>
                    {`$${s.price}, ${formatDuration(s.durationMinutes)}`}
                  </p>
                  <p className={styles.optionText}>{s.summary}</p>
                  <Link
                    href={`/book?service=${s.slug}`}
                    className="btn btn-sm"
                    aria-label={`Book ${s.name}`}
                  >
                    Book
                  </Link>
                </div>
              );
            })}
          </div>
          <p className={styles.links}>
            <Link href={more.href}>{more.label}</Link>
            <Link href={`/info#${category}`}>How to prepare</Link>
          </p>
        </div>
      </section>
    </>
  );
}
