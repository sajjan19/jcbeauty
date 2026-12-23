"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import gsap from "gsap";
import dash from "./dashboard.module.css";
import styles from "./page.module.css";

/**
 * Care advice, a list per kind of service. A computer has room for them all;
 * a phone starts with the first and opens the rest.
 */
export function CareGroups({ groups }: { groups: { title: string; lines: string[] }[] }) {
  const box = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const more = groups.slice(1).reduce((n, g) => n + g.lines.length, 0);

  function toggle() {
    const el = box.current!;
    // From wherever it is now, so a second tap halfway turns it around.
    const from = el.offsetHeight;
    gsap.killTweensOf(el);
    gsap.set(el, { clearProps: "height,overflow" });
    flushSync(() => setOpen(!open));
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.fromTo(
      el,
      { height: from, overflow: "hidden" },
      { height: el.offsetHeight, duration: 0.35, ease: "power3.out", clearProps: "height,overflow" },
    );
  }

  return (
    <>
      <div ref={box}>
        <div className={dash.careGroups} data-folded={open ? undefined : ""}>
          {groups.map((g) => (
            <div key={g.title} className={dash.careGroup}>
              {groups.length > 1 && <h3>{g.title}</h3>}
              <ul className={styles.careList}>
                {g.lines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      {more > 0 && (
        <button type="button" className={dash.careMore} aria-expanded={open} onClick={toggle}>
          {open ? "Show less" : `Show ${more} more`}
        </button>
      )}
    </>
  );
}
