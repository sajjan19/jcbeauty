"use client";

import gsap from "gsap";
import type { GalleryImage, TreatmentStep } from "@/lib/content";
import { TreatmentStory } from "../treatment-story";
import {
  VIEW,
  browHairs,
  crease,
  iris,
  lashes,
  lowerLid,
  opening,
  upperLid,
} from "./lashes";
import styles from "./story.module.css";

const NATURAL = "#85705f";
const TINTED = "#16130f";

/** The lashes curl up from the outer corner in, then a tint darkens them. */
function animate(tl: gsap.core.Timeline, root: HTMLElement) {
  gsap.utils.toArray<SVGPathElement>("[data-lash]", root).forEach((el, i) => {
    const { after, along } = lashes[i];
    tl.to(el, { attr: { d: after }, duration: 0.4, ease: "power2.inOut" }, 0.15 + along * 0.3);
    tl.to(el, { attr: { fill: TINTED }, duration: 0.2 }, 1.2 + along * 0.4);
  });
}

export function LashLiftStory({
  steps,
  photo,
}: {
  /** Four: as they grow, lifted, tinted, and the result. */
  steps: TreatmentStep[];
  photo: GalleryImage;
}) {
  return (
    <TreatmentStory steps={steps} photo={photo} view={VIEW} animate={animate}>
      <clipPath id="lash-eye-opening">
        <path d={opening} />
      </clipPath>
      <g className={styles.brow}>
        {browHairs.map((h, i) => (
          <line key={i} {...h} />
        ))}
      </g>
      <path className={styles.white} d={opening} />
      <g clipPath="url(#lash-eye-opening)">
        <circle className={styles.iris} {...iris} />
        <circle className={styles.pupil} cx={iris.cx} cy={iris.cy} r={17} />
        <circle className={styles.light} cx={iris.cx + 13} cy={iris.cy - 13} r={6} />
      </g>
      <path className={styles.crease} d={crease} />
      <path className={styles.lowerLid} d={lowerLid} />
      <path className={styles.upperLid} d={upperLid} />
      {lashes.map((l, i) => (
        <path key={i} data-lash d={l.before} fill={NATURAL} />
      ))}
    </TreatmentStory>
  );
}
