import type { Metadata } from "next";
import Link from "next/link";
import { careGuides, policies, serviceCategories } from "@/lib/content";
import { PageHeader } from "@/components/page-header";
import { LineIcon, PolicyIcon, policyKind } from "@/components/motifs";
import { SectionNav } from "@/components/section-nav";
import { CareTabs } from "./care-tabs";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Before & Aftercare",
  description:
    "How to prepare for your brow, lash or skin appointment, how to look after your results and the booking policies.",
};

// The care guides in the same order as the services.
const guides = [...careGuides].sort(
  (a, b) =>
    serviceCategories.findIndex((c) => c.id === a.category) -
    serviceCategories.findIndex((c) => c.id === b.category),
);

const categoryLabel = (id: string) =>
  serviceCategories.find((c) => c.id === id)?.label ?? id;

const sections = [
  {
    id: "care",
    label: "Before & after",
    icon: <LineIcon name="browAndEye" size={20} />,
  },
  {
    id: "policies",
    label: "Booking policies",
    icon: <LineIcon name="calendar" size={20} />,
  },
  {
    id: "faq",
    label: "Questions",
    icon: <LineIcon name="consult" size={20} />,
  },
];

export default function InfoPage() {
  return (
    <>
      <PageHeader
        eyebrow="Good to know"
        title="Before, after & booking information."
      />

      <section className="section-sm">
        <div className="container">
          <div className={styles.layout}>
            <SectionNav label="Info sections" groups={sections} />

            <div>
              <CareTabs
                guides={guides.map((g) => ({
                  category: g.category,
                  label: categoryLabel(g.category),
                  before: g.before,
                  after: g.after,
                }))}
              />

              <div className={styles.questions}>
                <h3 className={styles.questionsTitle}>Have questions?</h3>
                <p>
                  Not sure if any of these guidelines apply to you? Send me a
                  message before booking and I&apos;ll be happy to help.
                </p>
              </div>

              <hr className="rule" />

              {/* ── Policies ────────────────────── */}
              <section id="policies" className={styles.policies}>
                <p className="eyebrow">Booking policies</p>
                <h2 className={styles.blockTitle}>A few things to know</h2>
                <div className={styles.policyGrid}>
                  {policies.map((policy) => {
                    const kind = policyKind(policy.title);
                    return (
                      <div key={policy.title} className={styles.policy}>
                        <h3 className={styles.policyTitle}>
                          {kind && <PolicyIcon kind={kind} size={22} />}
                          {policy.title}
                        </h3>
                        <p
                          className={
                            policy.figure.length > 7
                              ? `${styles.policyFigure} ${styles.policyFigureWords}`
                              : styles.policyFigure
                          }
                        >
                          {policy.figure}
                        </p>
                        <p className={styles.policyBody}>{policy.body}</p>
                      </div>
                    );
                  })}
                </div>
              </section>

              <hr className="rule" />

              {/* ── FAQs live on their own page ─── */}
              <section id="faq" className={styles.faqSection}>
                <p className="eyebrow">Questions</p>
                <h2 className={styles.blockTitle}>Still have questions?</h2>
                <p className={styles.faqA}>
                  Visit the FAQ page for more information about services,
                  treatment downtime, results, deposits and cancellations.
                </p>
              </section>
            </div>
          </div>

          <div className={`${styles.cta} btn-pair`}>
            <Link href="/faq" className="btn btn-outline">
              Read the FAQ
            </Link>
            <Link href="/book" className="btn">
              <span className="label-long">Book an Appointment</span>
              <span className="label-short">Book Now</span>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
