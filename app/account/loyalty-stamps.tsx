"use client";

import { useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import styles from "./loyalty-stamps.module.css";

gsap.registerPlugin(useGSAP);

/**
 * The row of stamps on the loyalty card.
 *
 * Opening the account fills the stamps in one by one, once per session. A
 * stamp earned since last time is pressed on harder, and a full card sets
 * off a small burst around the reward.
 *
 * The stamps are in the page from the start; the stylesheet only holds them
 * back when scripts can run and motion is welcome, and lets them through by
 * itself if this never gets to play.
 */

/** Count last shown, so a newly earned stamp can be told apart. */
const SEEN = "jc_stamps_seen";
/** Count already played this session, so moving between tabs doesn't replay. */
const PLAYED = "jc_stamps_played";

const RAYS = 10;

function read(storage: () => Storage, key: string): number | null {
  try {
    const value = storage().getItem(key);
    return value === null ? null : Number(value);
  } catch {
    return null;
  }
}

function remember(count: number) {
  try {
    localStorage.setItem(SEEN, String(count));
    sessionStorage.setItem(PLAYED, String(count));
  } catch {
    // Storage is off: it just plays each time.
  }
}

export function LoyaltyStamps({
  stamps,
  needed,
  reward,
  rewardReady,
}: {
  stamps: number;
  needed: number;
  reward: number;
  rewardReady: boolean;
}) {
  const root = useRef<HTMLOListElement>(null);

  useGSAP(
    () => {
      const inks = gsap.utils.toArray<HTMLElement>("[data-ink]", root.current);
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (reduced || inks.length === 0 || read(() => sessionStorage, PLAYED) === stamps) {
        gsap.set(inks, { autoAlpha: 1 });
        remember(stamps);
        return;
      }

      const seen = read(() => localStorage, SEEN);
      const isNew = (i: number) => seen !== null && i >= seen;

      const tl = gsap.timeline({ delay: 0.2, onComplete: () => remember(stamps) });

      inks.slice(0, stamps).forEach((ink, i) => {
        if (isNew(i)) {
          // Pressed on: comes down from above, and the ring gives a little.
          tl.fromTo(
            ink,
            { autoAlpha: 0, scale: 1.9, rotation: -14 },
            { autoAlpha: 1, scale: 1, rotation: 0, duration: 0.32, ease: "power3.in" },
            ">0.12",
          ).fromTo(
            ink.parentElement,
            { scale: 0.88 },
            { scale: 1, duration: 0.45, ease: "back.out(2.5)", immediateRender: false },
          );
        } else {
          tl.fromTo(
            ink,
            { autoAlpha: 0, scale: 0.4 },
            { autoAlpha: 1, scale: 1, duration: 0.34, ease: "back.out(1.7)" },
            i * 0.08,
          );
        }
      });

      if (rewardReady) {
        tl.addLabel("reward", ">-0.05")
          .fromTo(
            inks[inks.length - 1],
            { autoAlpha: 0, scale: 0.4 },
            { autoAlpha: 1, scale: 1, duration: 0.5, ease: "back.out(2.2)" },
            "reward",
          )
          .fromTo(
            "[data-ring]",
            { opacity: 0.9, scale: 1 },
            { opacity: 0, scale: 1.7, duration: 0.7, ease: "power2.out", immediateRender: false },
            "reward+=0.1",
          )
          .fromTo(
            "[data-ray]",
            { opacity: 1, attr: { y1: -4, y2: 6 } },
            {
              attr: { y1: -34, y2: -26 },
              duration: 0.7,
              ease: "power2.out",
              immediateRender: false,
            },
            "reward+=0.1",
          )
          .to("[data-ray]", { opacity: 0, duration: 0.35, ease: "none" }, "reward+=0.45");
      }
    },
    { scope: root, dependencies: [stamps, rewardReady], revertOnUpdate: true },
  );

  return (
    <ol ref={root} className={styles.stamps}>
      {Array.from({ length: needed }, (_, i) => (
        <li key={i} className={styles.stamp}>
          {i < stamps && <span data-ink className={styles.ink} aria-hidden="true" />}
          <span className="sr-only">
            Visit {i + 1}
            {i < stamps ? ", stamped" : ""}
          </span>
        </li>
      ))}
      <li className={`${styles.stamp} ${styles.reward} ${rewardReady ? styles.rewardReady : ""}`}>
        {`$${reward}`}
        {rewardReady && (
          <>
            <span className="sr-only"> off, ready to use</span>
            <span data-ring className={styles.ring} aria-hidden="true" />
            <svg className={styles.rays} viewBox="0 0 100 100" aria-hidden="true">
              {Array.from({ length: RAYS }, (_, i) => (
                <g key={i} transform={`rotate(${(360 / RAYS) * i} 50 50)`}>
                  <line data-ray x1="50" x2="50" y1="50" y2="50" />
                </g>
              ))}
            </svg>
            <span data-ink className={styles.ink} aria-hidden="true">
              {`$${reward}`}
            </span>
          </>
        )}
      </li>
    </ol>
  );
}
