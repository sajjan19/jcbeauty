"use client";

import { useEffect, useRef } from "react";
import { SEEN_KEY } from "@/lib/first-visit";

/**
 * A number that counts up from 0 the first time someone visits. Everyone
 * else, and anyone who prefers reduced motion, sees the final value.
 */
export function CountUp({
  value,
  duration = 1400,
  delay = 300,
}: {
  value: number;
  duration?: number;
  delay?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    const root = document.documentElement;
    if (!el || !root.hasAttribute("data-first-visit")) return;

    // Counts as seen as soon as it starts, so it never plays twice.
    try {
      localStorage.setItem(SEEN_KEY, "1");
    } catch {}

    const finish = () => {
      el.textContent = String(value);
      el.setAttribute("data-counted", "");
      root.removeAttribute("data-first-visit");
    };

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      finish();
      return;
    }

    let frame = 0;
    let start = 0;
    el.textContent = "0";
    el.setAttribute("data-counted", "");

    const tick = (now: number) => {
      if (!start) start = now;
      const t = Math.min((now - start) / duration, 1);
      // Ease out, so it slows as it lands on the number.
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = String(Math.round(eased * value));
      if (t < 1) frame = requestAnimationFrame(tick);
      else finish();
    };
    const timer = window.setTimeout(() => {
      frame = requestAnimationFrame(tick);
    }, delay);

    return () => {
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
      el.textContent = String(value);
    };
  }, [value, duration, delay]);

  return (
    <span ref={ref} data-count-up className="count-up">
      {value}
    </span>
  );
}
