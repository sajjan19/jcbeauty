import type { Metadata } from "next";
import Link from "next/link";
import { careGuides, policies, serviceCategories } from "@/lib/content";
import { PageHeader } from "@/components/page-header";
import {
  CategoryIcon,
  LineIcon,
  PolicyIcon,
  policyKind,
} from "@/components/motifs";
import { SectionNav } from "@/components/section-nav";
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
  ...guides.map((g) => ({
    id: g.category,
    label: categoryLabel(g.category),
    icon: <CategoryIcon category={g.category} size={20} />,
  })),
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
        title="Before, after & the fine print."
        lede="A few minutes of prep makes a real difference to your results. Please read the list for your service before booking, since some points decide whether it can go ahead at all."
      />

      <section className="section-sm">
        <div className="container">
          <div className={styles.layout}>
            <SectionNav label="Info sections" groups={sections} />

            <div>
              {/* One card per kind of service: what to do before, what after. */}
              <div id="pre-appointment" className={styles.guides}>
                {guides.map((guide) => (
                  <section
                    key={guide.category}
                    id={guide.category}
                    className={styles.block}
                  >
                    <p className={`eyebrow ${styles.guideLabel}`}>
                      <CategoryIcon category={guide.category} size={24} />
                      {categoryLabel(guide.category)}
                    </p>
                    <div className={styles.columns}>
                      <div>
                        <h3 className={styles.guideTitle}>
                          Before you come in
                        </h3>
                        <ul className={styles.checkList}>
                          {guide.before.map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      </div>
                      <div
                        id={
                          guide.category === "brows" ? "aftercare" : undefined
                        }
                      >
                        <h3 className={styles.guideTitle}>Once you leave</h3>
                        <ul className={styles.checkList}>
                          {guide.after.map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </section>
                ))}
                <p className="hint">
                  Not sure whether something applies to you? Message me before
                  booking and we&apos;ll work it out. The first 24 hours after
                  any appointment matter most.
                </p>
              </div>

              <hr className="rule" />

              {/* ── Policies ────────────────────── */}
              <section id="policies" className={styles.policies}>
                <p className="eyebrow">Booking policies</p>
                <h2 className={styles.blockTitle}>The fine print</h2>
                <div className={styles.policyGrid}>
                  {policies.map((policy) => (
                    <div key={policy.title} className={styles.policy}>
                      <h3 className={styles.policyTitle}>
                        {policyKind(policy.title) && (
                          <PolicyIcon
                            kind={policyKind(policy.title)!}
                            size={26}
                          />
                        )}
                        {policy.title}
                      </h3>
                      <p className={styles.policyBody}>{policy.body}</p>
                    </div>
                  ))}
                </div>
              </section>

              <hr className="rule" />

              {/* ── FAQs live on their own page ─── */}
              <section id="faq" className={styles.faqSection}>
                <p className="eyebrow">Questions</p>
                <h2 className={styles.blockTitle}>Still have questions?</h2>
                <p className={styles.faqA}>
                  The FAQ covers each service in detail, from downtime and how
                  long results last to deposits and cancellations.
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
