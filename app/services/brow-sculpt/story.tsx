"use client";

import gsap from "gsap";
import type { GalleryImage, TreatmentStep } from "@/lib/content";
import { THREAD } from "../drawing";
import { TreatmentStory } from "../treatment-story";
import {
  VIEW,
  brow,
  crease,
  guides,
  lashes,
  lid,
  outline,
  strays,
  threadPath,
} from "./brow";
import styles from "./story.module.css";

const NATURAL = "#7d6858";
const TINTED = "#1f1a17";

function animate(tl: gsap.core.Timeline, root: HTMLElement) {
  // The measuring lines go, but the shape stays to thread around.
  tl.to("[data-guide]", { opacity: 0, duration: 0.12 }, 0.12);

  // The thread works along underneath to the tail, then back above.
  tl.to("[data-thread]", { opacity: 1, duration: 0.06 }, 0.16);
  threadPath.slice(1).forEach((transform, i) => {
    tl.to("[data-thread]", { attr: { transform }, duration: 0.08 }, 0.22 + i * 0.08);
  });
  tl.to("[data-thread]", { opacity: 0, duration: 0.06 }, 0.78);
  gsap.utils.toArray<SVGPathElement>("[data-stray]", root).forEach((el, i) => {
    const { along, below, transform } = strays[i];
    tl.to(
      el,
      { attr: { transform: `${transform} rotate(50) scale(0.2)` }, opacity: 0, duration: 0.05 },
      below ? 0.22 + along * 0.24 : 0.54 + (1 - along) * 0.24,
    );
  });
  tl.to("[data-outline]", { opacity: 0, duration: 0.1 }, 0.8);

  // A tint deepens the brow from its head to its tail.
  gsap.utils.toArray<SVGPathElement>("[data-hair]", root).forEach((el, i) => {
    tl.to(el, { attr: { fill: TINTED }, duration: 0.2 }, 1.2 + brow[i].along * 0.4);
  });
}

export function BrowSculptStory({
  steps,
  photo,
}: {
  /** Four: mapped, threaded, tinted, and the result. */
  steps: TreatmentStep[];
  photo: GalleryImage;
}) {
  return (
    <TreatmentStory steps={steps} photo={photo} view={VIEW} animate={animate}>
      <path className={styles.lid} d={lid} />
      <path className={styles.crease} d={crease} />
      {lashes.map((l) => (
        <line key={l.x1} className={styles.lash} {...l} />
      ))}
      {strays.map((h, i) => (
        <path key={i} data-stray d={h.d} transform={h.transform} fill={NATURAL} />
      ))}
      {brow.map((h, i) => (
        <path key={i} data-hair d={h.d} transform={h.transform} fill={NATURAL} />
      ))}
      <path data-outline className={styles.outline} d={outline} />
      {guides.map((g) => (
        <line key={g.x2} data-guide className={styles.guide} {...g} />
      ))}
      <g data-thread className={styles.thread} transform={threadPath[0]}>
        {THREAD.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
    </TreatmentStory>
  );
}
