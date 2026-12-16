"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Marks each `[data-animate]` element with `data-inview` the first time it
 * scrolls into view, so its CSS animation plays then rather than off
 * screen on page load. Rendered once in the root layout; it re-scans after
 * each navigation to pick up the new page's elements.
 */
export function AnimateOnView() {
  const pathname = usePathname();

  useEffect(() => {
    const elements = document.querySelectorAll<HTMLElement>(
      "[data-animate]:not([data-inview])",
    );
    if (elements.length === 0) return;

    if (!("IntersectionObserver" in window)) {
      elements.forEach((el) => el.setAttribute("data-inview", ""));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.setAttribute("data-inview", "");
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -12% 0px", threshold: 0.2 },
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [pathname]);

  return null;
}
