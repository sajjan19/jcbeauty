"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import gsap from "gsap";
import dash from "./dashboard.module.css";

export type CareGroup = { title: string; icon: React.ReactNode; lines: string[] };

/**
 * Care advice, a list per kind of service. A computer has room for them all;
 * a phone starts with the first and opens the rest.
 */
export function CareGroups({ groups }: { groups: CareGroup[] }) {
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
      {
        height: el.offsetHeight,
        duration: 0.35,
        ease: "power3.out",
        clearProps: "height,overflow",
      },
    );
  }

  return (
    <div className={dash.care}>
      <div ref={box}>
        <div className={dash.careGroups} data-folded={open ? undefined : ""}>
          {groups.map((g) => (
            <div key={g.title} className={dash.careGroup}>
              <h3>
                {g.icon}
                {g.title}
              </h3>
              <ul className={dash.careList}>
                {g.lines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      {more > 0 && (
        <button
          type="button"
          className={dash.careMore}
          aria-expanded={open}
          onClick={toggle}
        >
          {open ? "Show less" : `Show ${more} more`}
        </button>
      )}
    </div>
  );
}
