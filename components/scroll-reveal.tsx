"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { GalleryImage } from "@/lib/content";
import styles from "./scroll-reveal.module.css";

gsap.registerPlugin(useGSAP, ScrollTrigger);

/**
 * One brow, before to after, told by the scroll. The photo stays put while
 * the finished brow sweeps across it, then the view pulls back.
 *
 * Tied to the scroll, so it runs backwards too. With Reduce Motion on it's an
 * ordinary section, split half and half.
 */
export function ScrollReveal({
  before,
  after,
  service,
  price,
  length,
}: {
  before: GalleryImage;
  after: GalleryImage;
  service: { slug: string; name: string };
  price: number;
  length: string;
}) {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // 0.00–0.18  close on the natural brow
        // 0.18–0.66  the finished brow sweeps across
        // 0.60–0.88  the view pulls back
        // 0.72–0.86  what it was, and the way to book it
        gsap
          .timeline({
            defaults: { ease: "none" },
            scrollTrigger: {
              trigger: root.current,
              start: "top top+=76",
              end: "bottom bottom",
              scrub: 0.4,
            },
          })
          .fromTo("[data-frame]", { "--pos": "0%" }, { "--pos": "100%", duration: 0.48, ease: "sine.inOut" }, 0.18)
          .fromTo("[data-line]", { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.03 }, 0.18)
          .to("[data-line]", { autoAlpha: 0, duration: 0.03 }, 0.63)
          .fromTo("[data-zoom]", { scale: 1.4 }, { scale: 1, duration: 0.28, ease: "sine.inOut" }, 0.6)
          .fromTo("[data-was]", { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.025 }, 0.4)
          .fromTo("[data-now]", { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.025 }, 0.425)
          .fromTo("[data-end]", { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.14, ease: "power2.out" }, 0.72)
          .set({}, {}, 1);
      });
    },
    { scope: root },
  );

  return (
    <section ref={root} className={styles.stage} aria-label={`${service.name}, before and after`}>
      <div className={styles.pin}>
        <div className={`container ${styles.layout}`}>
          <div data-frame className={styles.frame}>
            <div data-zoom className={styles.zoom}>
              <Image src={before.src} alt={before.alt} fill sizes="(max-width: 899px) 140vw, 900px" className={styles.img} />
            </div>
            <div className={styles.after}>
              <div data-zoom className={styles.zoom}>
                <Image src={after.src} alt={after.alt} fill sizes="(max-width: 899px) 140vw, 900px" className={styles.img} />
              </div>
            </div>
            <span data-line className={styles.line} aria-hidden="true" />
          </div>

          <div className={styles.copy}>
            <h2 className={styles.title}>See the difference.</h2>
            <div className={styles.beats}>
              <p data-was>
                <strong>Before.</strong> Soft and full, with stray hairs above
                and below the arch.
              </p>
              <p data-now>
                <strong>After.</strong> Threaded into a clean shape, then tinted
                for definition.
              </p>
            </div>
            <div data-end className={styles.end}>
              <p className={styles.service}>
                {service.name}
                <span>
                  ${price}, {length}
                </span>
              </p>
              <Link href={`/book?service=${service.slug}`} className="btn">
                Book This
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
