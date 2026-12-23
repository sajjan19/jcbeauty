"use client";

import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import styles from "./touch-track.module.css";

gsap.registerPlugin(useGSAP);

/**
 * The line on a touch-up card, from the last visit to the recommended date.
 * It fills as the card comes into view; an overdue one runs to the end and
 * then turns red. The stylesheet holds it empty until then, as with the
 * loyalty stamps.
 */
export function TouchTrack({
  progress,
  overdue,
  label,
}: {
  /** Percent of the way to the recommended date. */
  progress: number;
  overdue: boolean;
  label: string;
}) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const el = root.current!;
      const fill = el.firstElementChild as HTMLElement;
      // Past here the script decides when it shows, not the stylesheet.
      fill.style.animation = "none";
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        gsap.set(fill, { scaleX: 1 });
        return;
      }

      const colours = getComputedStyle(el);
      const tl = gsap
        .timeline({ paused: true, delay: 0.15 })
        .fromTo(
          fill,
          { scaleX: 0, backgroundColor: colours.getPropertyValue("--track-fill") },
          { scaleX: 1, duration: 0.5 + progress / 160, ease: "power2.inOut" },
        );
      if (overdue) {
        tl.to(fill, {
          backgroundColor: colours.getPropertyValue("--track-late"),
          duration: 0.3,
          ease: "none",
        });
      }

      const seen = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return;
          tl.play();
          seen.disconnect();
        },
        { rootMargin: "0px 0px -12% 0px" },
      );
      seen.observe(el);
      return () => seen.disconnect();
    },
    { scope: root, dependencies: [progress, overdue], revertOnUpdate: true },
  );

  return (
    <div
      ref={root}
      className={`${styles.track} ${overdue ? styles.overdue : ""}`}
      role="img"
      aria-label={label}
    >
      <span className={styles.fill} style={{ width: `${progress}%` }} />
    </div>
  );
}
