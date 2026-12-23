"use client";

import gsap from "gsap";
import type { GalleryImage, TreatmentStep } from "@/lib/content";
import { TreatmentStory } from "../treatment-story";
import { VIEW, brow, lashes, strays, threadPath, type Hair } from "./brow-hairs";
import styles from "./story.module.css";

/** Where a hair sits, as an SVG transform. */
const place = (h: Hair, angle: number, size = 1) =>
  `translate(${h.x} ${h.y}) rotate(${angle}) scale(${size})`;

const threadAt = (i: number) => `translate(${threadPath[i].x} ${threadPath[i].y})`;

/** Hairs start a little shorter: lifted, more of each one shows. */
const RESTING = 0.82;

/** The hairs lift into place, then a thread takes the strays away. */
function animate(tl: gsap.core.Timeline, root: HTMLElement) {
  gsap.utils.toArray<SVGPathElement>("[data-hair]", root).forEach((el, i) => {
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
  gsap.utils.toArray<SVGPathElement>("[data-stray]", root).forEach((el, i) => {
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
}

export function LaminationStory({
  steps,
  photo,
}: {
  /** Four: as it grows, lifted, tidied, and the result. */
  steps: TreatmentStep[];
  photo: GalleryImage;
}) {
  return (
    <TreatmentStory steps={steps} photo={photo} view={VIEW} animate={animate}>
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
    </TreatmentStory>
  );
}
