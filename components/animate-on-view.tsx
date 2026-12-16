"use client";

import { useEffect } from "react";

/**
 * Marks each `[data-animate]` element with `data-inview` the first time it
 * scrolls into view, so its CSS animation plays then rather than off
 * screen on page load. Rendered once in the root layout. It also watches
 * for elements added later (a new page, or the next step of the booking
 * form), so those animate too.
 */
export function AnimateOnView() {
  useEffect(() => {
    const reveal = (el: Element) => el.setAttribute("data-inview", "");

    if (!("IntersectionObserver" in window)) {
      document.querySelectorAll("[data-animate]").forEach(reveal);
      return;
    }

    const seen = new WeakSet<Element>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          reveal(entry.target);
          io.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -12% 0px", threshold: 0.2 },
    );

    const scan = () => {
      document
        .querySelectorAll("[data-animate]:not([data-inview])")
        .forEach((el) => {
          if (seen.has(el)) return;
          seen.add(el);
          io.observe(el);
        });
    };

    scan();
    // Batched to one scan per frame, however many nodes change at once.
    let queued = false;
    const mo = new MutationObserver(() => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        scan();
      });
    });
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, []);

  return null;
}
