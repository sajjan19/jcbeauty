"use client";

import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";

gsap.registerPlugin(useGSAP);

/**
 * The Insights charts. Their bars grow when she switches to other dates, so
 * it's clear the chart changed. Opening the tab doesn't play anything, and
 * the figures themselves never move.
 */
export function GrowBars({
  range,
  children,
}: {
  /** Which dates are showing. */
  range: string;
  children: React.ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const shown = useRef(range);

  useGSAP(
    () => {
      if (shown.current === range) return;
      shown.current = range;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      const lines = gsap.utils.toArray<HTMLElement>("[data-line]", root.current);
      if (lines.length > 0) {
        gsap.fromTo(
          lines,
          { scaleX: 0 },
          {
            scaleX: 1,
            transformOrigin: "left",
            duration: 0.4,
            ease: "power3.out",
            stagger: { amount: 0.12 },
            clearProps: "transform,transformOrigin",
          },
        );
      }
    },
    { scope: root, dependencies: [range], revertOnUpdate: true },
  );

  return (
    <div ref={root} style={{ display: "contents" }}>
      {children}
    </div>
  );
}
