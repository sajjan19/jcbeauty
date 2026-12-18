import type { Metadata } from "next";
import Link from "next/link";
import { CategoryIcon, LineIcon } from "@/components/motifs";
import { faqGroups } from "@/lib/content";
import { PageHeader } from "@/components/page-header";
import { SectionNav } from "@/components/section-nav";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "FAQ",
  description:
    "Answers to common questions about microneedling, nano infusion, brow lamination, threading, tinting and Korean lash lifts, plus deposits and booking, from a certified Vancouver esthetician.",
};

// Lets Google show the questions directly in search results.
const structuredData = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqGroups.flatMap((group) =>
    group.items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.list ? `${item.a} ${item.list.join(", ")}.` : item.a,
      },
    })),
  ),
};

export default function FaqPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      <PageHeader
        eyebrow="Questions"
        title="Frequently asked."
        lede="Everything people usually ask about each service, before they book. Can't see your question? Message me and I'll answer it."
      />

      <section className="section-sm">
        <div className="container">
          <div className={styles.layout}>
            <SectionNav
              label="FAQ sections"
              groups={faqGroups.map(({ id, label, category }) => ({
                id,
                label,
                icon: category ? (
                  <CategoryIcon category={category} size={20} />
                ) : (
                  <LineIcon name="calendar" size={20} />
                ),
              }))}
            />

            <div className={styles.groups}>
              {faqGroups.map((group) => (
                <section
                  key={group.id}
                  id={group.id}
                  className={styles.group}
                  aria-labelledby={`${group.id}-title`}
                >
                  <h2 id={`${group.id}-title`} className={styles.groupTitle}>
                    {group.category ? (
                      <CategoryIcon category={group.category} size={32} />
                    ) : (
                      <LineIcon name="calendar" size={32} />
                    )}
                    {group.label}
                  </h2>
                  <div className={styles.faqs}>
                    {group.items.map((item) => (
                      <details key={item.q} className={styles.faq}>
                        <summary className={styles.faqQ}>{item.q}</summary>
                        <p className={styles.faqA}>{item.a}</p>
                        {item.list && (
                          <ul className={styles.faqList}>
                            {item.list.map((point) => (
                              <li key={point}>{point}</li>
                            ))}
                          </ul>
                        )}
                      </details>
                    ))}
                  </div>
                  {group.category && (
                    <p className={styles.more}>
                      <Link href={`/services#${group.category}`}>
                        See {group.label.toLowerCase()} prices
                      </Link>
                      {" · "}
                      <Link href={`/info#${group.category}`}>
                        Before &amp; aftercare
                      </Link>
                    </p>
                  )}
                </section>
              ))}
            </div>
          </div>

          <div className={`${styles.cta} btn-pair`}>
            <Link href="/book" className="btn">
              <span className="label-long">Book an Appointment</span>
              <span className="label-short">Book Now</span>
            </Link>
            <Link href="/contact" className="btn btn-outline">
              Ask a Question
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
