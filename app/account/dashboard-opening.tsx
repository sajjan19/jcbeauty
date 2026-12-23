"use client";

import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";

gsap.registerPlugin(useGSAP);

/** Set once it has played; app/layout.tsx reads it before the first paint. */
const PLAYED = "jc_dash_opened";

/**
 * The first look at the dashboard each session: the date rises into place,
 * then what goes with it follows. Coming back to Home doesn't replay it.
 */
export function DashboardOpening({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const done = () => {
        delete document.documentElement.dataset.opening;
        try {
          sessionStorage.setItem(PLAYED, "1");
        } catch {}
      };
      let played = false;
      try {
        played = sessionStorage.getItem(PLAYED) === "1";
      } catch {
        // Storage is off: it just plays each time.
      }
      if (played || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        done();
        return;
      }

      gsap
        .timeline({ defaults: { ease: "expo.out" }, onStart: done })
        .fromTo(
          "[data-rise]",
          { yPercent: 105, autoAlpha: 1 },
          { yPercent: 0, duration: 0.8, clearProps: "all" },
          0.05,
        )
        .fromTo(
          "[data-show]",
          { autoAlpha: 0, y: 10 },
          { autoAlpha: 1, y: 0, duration: 0.5, stagger: 0.05, clearProps: "all" },
          0.25,
        );
    },
    { scope: root },
  );

  return <div ref={root}>{children}</div>;
}
