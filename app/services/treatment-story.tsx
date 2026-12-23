"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { GalleryImage, TreatmentStep } from "@/lib/content";
import styles from "./treatment-story.module.css";

gsap.registerPlugin(useGSAP, ScrollTrigger);

/**
 * A treatment told by scrolling. The drawing stays put while the steps go
 * past, and at the last one it becomes the photo of a real result, if
 * there is one.
 *
 * Tied to the scroll, so it runs backwards too and never makes anyone wait.
 * With Reduce Motion on, each step simply shows its finished picture.
 */
export function TreatmentStory({
  steps,
  photo,
  view,
  animate,
  children,
}: {
  steps: TreatmentStep[];
  photo?: GalleryImage;
  /** The drawing's size: the photo's own, where there is one. */
  view: { width: number; height: number };
  /**
   * Adds the drawing's changes to the timeline. One unit of time per step:
   * make each change around the middle of the gap between two steps, so
   * there's a rest on either side to read in.
   */
  animate: (tl: gsap.core.Timeline, root: HTMLElement) => void;
  /** The drawing: SVG at that size, as it looks at the first step. */
  children: React.ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  useGSAP(
    () => {
      const last = steps.length - 1;
      const panels = gsap.utils.toArray<HTMLElement>("[data-step]", root.current);

      const tl = gsap.timeline({ paused: true, defaults: { ease: "none" } });
      animate(tl, root.current!);
      if (photo) tl.to("[data-photo]", { autoAlpha: 1, duration: 0.5 }, last - 0.75);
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
        <div
          className={styles.stage}
          style={{ aspectRatio: `${view.width} / ${view.height}` }}
        >
          <svg
            viewBox={`0 0 ${view.width} ${view.height}`}
            // Crops the way the photo does, so the two always line up.
            preserveAspectRatio="xMidYMid slice"
            className={styles.drawing}
            aria-hidden="true"
          >
            {children}
          </svg>
          {photo && (
            <div data-photo className={styles.photo}>
              <Image
                src={photo.src}
                alt={photo.alt}
                fill
                sizes="(max-width: 899px) 100vw, 620px"
              />
            </div>
          )}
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
