import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { business as details } from "@/lib/content";
import { isUploaded } from "@/lib/photo-src";
import { getAbout, getBusiness } from "@/lib/site-content";
import { InstagramIcon } from "@/components/icons";
import { PageHeader } from "@/components/page-header";
import { LogoLockup } from "@/components/logo";
import { TrainingPath } from "./training-path";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: `About ${details.artist}`,
  description: `Meet ${details.artist}, a certified esthetician in ${details.city} specialising in brow lamination, sculpting, tinting, lash lifts and skin treatments.`,
};

export default function AboutPage() {
  const about = getAbout();
  const business = getBusiness();

  return (
    <>
      <PageHeader title={about.title} />

      <section className="section-sm">
        <div className="container">
          <div className={styles.intro}>
            <div className={styles.portrait}>
              {about.portrait ? (
                <Image
                  src={about.portrait}
                  alt={`Portrait of ${business.artist}`}
                  fill
                  sizes="(max-width: 860px) 320px, 420px"
                  className={styles.portraitImg}
                  unoptimized={isUploaded(about.portrait)}
                  priority
                />
              ) : (
                <LogoLockup size={200} />
              )}
            </div>

            <div className={styles.bio}>
              {about.paragraphs.map((p) => (
                <p key={p} className={styles.paragraph}>
                  {p}
                </p>
              ))}

              <div className={`${styles.actions} btn-pair`}>
                <Link href="/book" className="btn">
                  <span className="label-long">Book with Japman</span>
                  <span className="label-short">Book Now</span>
                </Link>
                <a
                  href={business.instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-outline"
                >
                  <InstagramIcon size={15} />@{business.instagram}
                </a>
              </div>
            </div>
          </div>

          {/* Hidden when the certifications list in content.ts is empty. */}
          {about.certifications.length > 0 && (
            <TrainingPath
              certifications={about.certifications}
              artist={business.artist}
              city={business.city}
            />
          )}
        </div>
      </section>
    </>
  );
}
