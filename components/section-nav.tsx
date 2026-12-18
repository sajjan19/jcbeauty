"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import styles from "./section-nav.module.css";

/**
 * Links to the sections of a long page: a bar across the top on phones, a
 * list on the left on computers. Either stays pinned while scrolling and highlights whichever
 * section is on screen, so it's always clear where you are on a long page.
 */
export function SectionNav({
  groups,
  label,
}: {
  /** icon: shown beside the section you're on, in the sidebar. */
  groups: { id: string; label: string; icon?: ReactNode }[];
  label: string;
}) {
  const [active, setActive] = useState(groups[0]?.id);
  const barRef = useRef<HTMLElement>(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      // A section counts as current once its top passes a line: a third
      // of the way down the screen, and never above the bar on phones or
      // the sidebar's pinned top on computers (it slides up near the end).
      const el = barRef.current;
      const bar = el?.getBoundingClientRect();
      const sidebar = bar ? bar.height > bar.width : false;
      const edge = !el
        ? 0
        : sidebar
          ? parseFloat(getComputedStyle(el).top) || 0
          : bar!.bottom;
      const line = Math.max(edge + 40, window.innerHeight * 0.35);
      let current = groups[0]?.id;
      for (const { id } of groups) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= line) current = id;
      }
      // At the very bottom, the last section wins even if it's short.
      const atEnd =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 2;
      if (atEnd) current = groups[groups.length - 1]?.id;
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [groups]);

  // On phones the buttons scroll sideways: keep the current one in view.
  useEffect(() => {
    const bar = barRef.current;
    const chip = bar?.querySelector<HTMLElement>(`[data-id="${active}"]`);
    if (!bar || !chip) return;
    const left = chip.offsetLeft - (bar.clientWidth - chip.clientWidth) / 2;
    bar.scrollTo({ left, behavior: "smooth" });
  }, [active]);

  return (
    <nav ref={barRef} className={styles.jump} aria-label={label}>
      {groups.map((group) => (
        <a
          key={group.id}
          href={`#${group.id}`}
          data-id={group.id}
          className={`${styles.chip} ${
            active === group.id ? styles.chipActive : ""
          }`}
          aria-current={active === group.id ? "true" : undefined}
          onClick={() => setActive(group.id)}
        >
          {group.icon && <span className={styles.icon}>{group.icon}</span>}
          {group.label}
        </a>
      ))}
    </nav>
  );
}
