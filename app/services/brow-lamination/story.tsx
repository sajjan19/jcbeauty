"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { GalleryImage, TreatmentStep } from "@/lib/content";
import { VIEW, brow, lashes, strays, threadPath, type Hair } from "./brow-hairs";
import styles from "./story.module.css";

gsap.registerPlugin(useGSAP, ScrollTrigger);

/** Where a hair sits, as an SVG transform. */
const place = (h: Hair, angle: number, size = 1) =>
  `translate(${h.x} ${h.y}) rotate(${angle}) scale(${size})`;

const threadAt = (i: number) => `translate(${threadPath[i].x} ${threadPath[i].y})`;

/** Hairs start a little shorter: lifted, more of each one shows. */
const RESTING = 0.82;

/**
 * Brow lamination, told by scrolling. The drawing stays put while the steps
 * go past: the hairs lift into place, a thread takes the strays away, and
 * the drawing becomes the photo of the real result.
 *
 * Tied to the scroll, so it runs backwards too and never makes anyone wait.
 * With Reduce Motion on, each step simply shows its finished picture.
 */
export function LaminationStory({
  steps,
  photo,
}: {
  /** Four: as it grows, lifted, tidied, and the result. */
  steps: TreatmentStep[];
  photo: GalleryImage;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  useGSAP(
    () => {
      const last = steps.length - 1;
      const panels = gsap.utils.toArray<HTMLElement>("[data-step]", root.current);

      // One unit of time per step. Each change happens in the middle of the
      // gap between two steps, so there's a rest on either side to read in.
      const tl = gsap.timeline({ paused: true, defaults: { ease: "none" } });

      gsap.utils.toArray<SVGPathElement>("[data-hair]", root.current).forEach((el, i) => {
        tl.to(
          el,
          { attr: { transform: place(brow[i], brow[i].after) }, duration: 0.4, ease: "power2.inOut" },
          0.15 + brow[i].along * 0.3,
        );
      });

      tl.to("[data-thread]", { opacity: 1, duration: 0.08 }, 1.12);
      threadPath.slice(1).forEach((_, i) => {
        tl.to("[data-thread]", { attr: { transform: threadAt(i + 1) }, duration: 0.15 }, 1.2 + i * 0.15);
      });
      tl.to("[data-thread]", { opacity: 0, duration: 0.08 }, 1.8);
      gsap.utils.toArray<SVGPathElement>("[data-stray]", root.current).forEach((el, i) => {
        tl.to(
          el,
          {
            attr: { transform: place(strays[i], strays[i].after + 50, 0.2) },
            opacity: 0,
            duration: 0.08,
          },
          1.2 + strays[i].along * 0.6,
        );
      });

      tl.to("[data-photo]", { autoAlpha: 1, duration: 0.5 }, 2.25);
      tl.set({}, {}, last);

      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      // On a phone the drawing fills the top, so steps are read lower down.
      const line = () => (window.innerWidth < 900 ? "72%" : "50%");

      ScrollTrigger.create({
        trigger: panels[0],
        endTrigger: panels[last],
        start: () => `center ${line()}`,
        end: () => `center ${line()}`,
        invalidateOnRefresh: true,
        animation: still ? undefined : tl,
        scrub: still ? undefined : 0.4,
        onUpdate: (self) => {
          const step = Math.round(self.progress * last);
          setActive(step);
          if (still) tl.time(step);
        },
      });
    },
    { scope: root },
  );

  return (
    <div ref={root} className={styles.story}>
      <div className={styles.stageColumn}>
        <div className={styles.stage}>
          <svg
            viewBox={`0 0 ${VIEW.width} ${VIEW.height}`}
            // Crops the way the photo does, so the two always line up.
            preserveAspectRatio="xMidYMid slice"
            className={styles.drawing}
            aria-hidden="true"
          >
            <path className={styles.lid} d="M592 352Q500 440 335 508" />
            <path className={styles.crease} d="M578 312Q470 330 372 430" />
            {lashes.map((l) => (
              <line key={l.x1} className={styles.lash} {...l} />
            ))}
            <g className={styles.hairs}>
              {strays.map((h, i) => (
                <path key={i} data-stray d={h.d} transform={place(h, h.before)} />
              ))}
              {brow.map((h, i) => (
                <path key={i} data-hair d={h.d} transform={place(h, h.before, RESTING)} />
              ))}
            </g>
            {/* The thread, twisted where it catches the hairs. */}
            <g data-thread className={styles.thread} transform={threadAt(0)}>
              <path d="M-30 -210C-26 -90 -12 -30 0 0C12 30 60 120 150 190" />
              <path d="M40 -205C26 -90 12 -30 0 0C-12 30 10 130 70 215" />
            </g>
          </svg>
          <div data-photo className={styles.photo}>
            <Image
              src={photo.src}
              alt={photo.alt}
              fill
              sizes="(max-width: 899px) 100vw, 620px"
            />
          </div>
        </div>
      </div>

      <ol className={styles.steps}>
        {steps.map((step, i) => (
          <li
            key={step.title}
            data-step
            className={styles.step}
            data-active={i === active || undefined}
          >
            <h2 className={styles.stepTitle}>{step.title}</h2>
            <p className={styles.stepText}>{step.text}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
