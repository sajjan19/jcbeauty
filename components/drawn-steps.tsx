"use client";

import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import styles from "./drawn-steps.module.css";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const STEPS = [
  ["Consultation", "We talk about what you want and what your skin, brows or lashes can take."],
  ["A plan for you", "I map your brows to your face, or assess your skin, before we start."],
  ["The service", "You're the only client in the studio, so there's no rush."],
  ["Aftercare", "I'll tell you how to look after your results so they last."],
];

/** The four steps, joined by a brow-like stroke that draws as they arrive. */
export function DrawnSteps() {
  const root = useRef<HTMLOListElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(
        {
          wide: "(min-width: 1000px) and (prefers-reduced-motion: no-preference)",
          tall: "(max-width: 999px) and (prefers-reduced-motion: no-preference)",
        },
        (ctx) => {
          const wide = ctx.conditions!.wide;
          const items = gsap.utils.toArray<HTMLElement>("[data-step]", root.current);
          const tl = gsap.timeline({
            defaults: { ease: "none" },
            scrollTrigger: {
              trigger: root.current,
              start: wide ? "top 82%" : "top 70%",
              end: wide ? "top 34%" : "bottom 70%",
              scrub: 0.4,
            },
          });
          tl.fromTo(
            "[data-ink]",
            { clipPath: wide ? "inset(0 100% 0 0)" : "inset(0 0 100% 0)" },
            { clipPath: "inset(0 0% 0% 0)", duration: items.length },
            0,
          );
          items.forEach((item, i) => {
            tl.fromTo(item, { opacity: 0.25 }, { opacity: 1, duration: 0.5 }, i);
          });
        },
      );
    },
    { scope: root },
  );

  return (
    <ol ref={root} className={styles.steps}>
      <li className={styles.line} aria-hidden="true">
        {["ghost", "ink"].map((kind) => (
          <span key={kind} className={styles[kind]} {...(kind === "ink" ? { "data-ink": true } : {})}>
            {/* Rises gently, peaks past the middle, then tapers, like a brow. */}
            <svg viewBox="0 0 1000 60" preserveAspectRatio="none" className={styles.across}>
              <path d="M0 54 C 220 40, 480 8, 700 8 C 820 8, 920 26, 1000 50" />
            </svg>
            <svg viewBox="0 0 20 1000" preserveAspectRatio="none" className={styles.down}>
              <path d="M4 0 C 10 220, 17 480, 17 700 C 17 820, 11 920, 5 1000" />
            </svg>
          </span>
        ))}
      </li>
      {STEPS.map(([title, body], i) => (
        <li key={title} data-step className={styles.step}>
          <span className={styles.number} aria-hidden="true">{`0${i + 1}`}</span>
          <h3 className={styles.title}>{title}</h3>
          <p className={styles.body}>{body}</p>
        </li>
      ))}
    </ol>
  );
}
