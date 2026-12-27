"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { Certification } from "@/lib/content";
import styles from "./training-path.module.css";

gsap.registerPlugin(useGSAP, ScrollTrigger);

/**
 * Her training as one line that draws itself down the page, past each
 * certificate and on to the studio.
 */
export function TrainingPath({
  certifications,
  artist,
  city,
}: {
  certifications: Certification[];
  artist: string;
  city: string;
}) {
  const root = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      // The line is drawn to where the dots actually are, bowing a little
      // to one side and then the other between them.
      const line = root.current!.querySelector<HTMLElement>("[data-line]")!;
      const draw = () => {
        const box = line.parentElement!.getBoundingClientRect();
        const dots = [...root.current!.querySelectorAll<HTMLElement>("[data-stop]")].map(
          (stop) => {
            const at = stop.getBoundingClientRect();
            const dot = stop.querySelector<HTMLElement>("[data-dot]")!;
            // Its place in the layout, whatever size it is mid-animation.
            return at.top - box.top + dot.offsetTop + dot.offsetHeight / 2;
          },
        );
        const bow = line.offsetWidth / 2;
        const mid = bow;
        let d = `M${mid} 0`;
        let from = 0;
        dots.forEach((y, i) => {
          const reach = Math.min(bow * 1.2, (y - from) * 0.12);
          const x = mid + (i % 2 ? -reach : reach);
          d += ` C${x} ${from + (y - from) * 0.35} ${x} ${from + (y - from) * 0.65} ${mid} ${y}`;
          from = y;
        });
        line.style.height = `${from}px`;
        line.querySelectorAll("path").forEach((p) => p.setAttribute("d", d));
      };
      draw();
      const watch = new ResizeObserver(() => {
        draw();
        ScrollTrigger.refresh();
      });
      watch.observe(line.parentElement!);

      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.fromTo(
          "[data-ink]",
          { clipPath: "inset(0 0 100% 0)" },
          {
            clipPath: "inset(0 0 0% 0)",
            ease: "none",
            scrollTrigger: { trigger: "[data-line]", start: "top 62%", end: "bottom 62%", scrub: 0.3 },
          },
        );
        gsap.utils.toArray<HTMLElement>("[data-stop]", root.current).forEach((stop) => {
          const dot = stop.querySelector("[data-dot]");
          const body = stop.querySelector("[data-body]");
          // The dot fills as the line reaches it.
          gsap.fromTo(
            dot,
            { scale: 0.5, backgroundColor: "#f0e9e2" },
            {
              scale: 1,
              backgroundColor: "#16130f",
              duration: 0.25,
              ease: "power2.out",
              scrollTrigger: { trigger: dot, start: "center 62%", toggleActions: "play none none reverse" },
            },
          );
          // The certificate shows as soon as it's on screen, so the "See
          // certificates" link never lands on an empty space.
          gsap.fromTo(
            body,
            { autoAlpha: 0, y: 16 },
            {
              autoAlpha: 1,
              y: 0,
              duration: 0.45,
              ease: "power2.out",
              scrollTrigger: { trigger: stop, start: "top 85%", toggleActions: "play none none reverse" },
            },
          );
        });
      });
      return () => watch.disconnect();
    },
    { scope: root },
  );

  return (
    <section ref={root} id="certifications" className={styles.section} aria-labelledby="training">
      <h2 id="training" className={styles.title}>Trained in all three.</h2>
      <div className={styles.route}>
        <div data-line className={styles.line} aria-hidden="true">
          {["ghost", "ink"].map((kind) => (
            <svg
              key={kind}
              className={styles[kind]}
              {...(kind === "ink" ? { "data-ink": true } : {})}
            >
              <path />
            </svg>
          ))}
        </div>
        <ol className={styles.stops}>
          {certifications.map((cert) => (
            <li key={cert.name} data-stop className={styles.stop}>
              <span data-dot className={styles.dot} />
              <div data-body className={styles.body}>
                {cert.image && (
                  <a
                    href={cert.image}
                    target="_blank"
                    rel="noopener"
                    className={styles.photo}
                    aria-label={`View the ${cert.name} certificate full size`}
                  >
                    <Image
                      src={cert.image}
                      alt={`${cert.name} certificate of completion from ${cert.issuer}, awarded to ${artist}`}
                      fill
                      sizes="(max-width: 899px) 80vw, 420px"
                    />
                  </a>
                )}
                <h3 className={styles.name}>{cert.name}</h3>
                <p className={styles.meta}>
                  {cert.issuer}
                  {cert.year ? `, ${cert.year}` : ""}
                </p>
              </div>
            </li>
          ))}
          <li data-stop className={`${styles.stop} ${styles.last}`}>
            <span data-dot className={styles.dot} />
            <div data-body className={styles.body}>
              <h3 className={styles.name}>Now, a private studio</h3>
              <p className={styles.meta}>{city}. One client at a time.</p>
              <Link href="/book" className="btn">Book with Japman</Link>
            </div>
          </li>
        </ol>
      </div>
    </section>
  );
}
