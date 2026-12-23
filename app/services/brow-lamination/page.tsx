import type { Metadata } from "next";
import Link from "next/link";
import { gallery, getService, laminationSteps } from "@/lib/content";
import { formatDuration } from "@/lib/time";
import { PageHeader } from "@/components/page-header";
import { LaminationStory } from "./story";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "How Brow Lamination Works",
  description:
    "What happens in a brow lamination with Japman Chera in Vancouver: hairs lifted and set, strays tidied by threading, and the result.",
};

export default function BrowLaminationPage() {
  const plain = getService("brow-lamination")!;
  const tinted = getService("brow-lamination-tint")!;
  const result = gallery.find((g) => g.src === "/gallery/brow-lamination-after.jpg")!;

  return (
    <>
      <PageHeader eyebrow="Step by step" title="How brow lamination works.">
        <Link href={`/book?service=${plain.slug}`} className="btn">
          Book
        </Link>
        <Link href="/services#brows" className="btn btn-outline">
          Brow Prices
        </Link>
      </PageHeader>

      <section className="section-sm">
        <div className="container">
          <LaminationStory
            steps={laminationSteps}
            photo={{ src: result.src, alt: result.alt }}
          />

          <div className={styles.end}>
            {[plain, tinted].map((s) => (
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
            ))}
          </div>
          <p className={styles.links}>
            <Link href="/gallery">See more before and afters</Link>
            <Link href="/info#brows">How to prepare</Link>
          </p>
        </div>
      </section>
    </>
  );
}
