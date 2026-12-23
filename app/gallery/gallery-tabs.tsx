"use client";

import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import gsap from "gsap";
import { Flip } from "gsap/Flip";
import type { GalleryItem, ServiceCategory } from "@/lib/content";
import { CategoryIcon } from "@/components/motifs";
import { GalleryGrid } from "@/components/gallery-grid";
import styles from "./gallery-tabs.module.css";

gsap.registerPlugin(Flip);

type Filter = ServiceCategory | "all";

/**
 * The gallery with a tab per kind of service. Switching slides the photos
 * that stay to their new places while the others fade out or in.
 */
export function GalleryTabs({
  items,
  categories,
}: {
  items: GalleryItem[];
  /** Every kind of service, including any with no photos yet. */
  categories: { id: ServiceCategory; label: string }[];
}) {
  const [filter, setFilter] = useState<Filter>("all");
  const area = useRef<HTMLDivElement>(null);
  // How things stood just before a tap, for the move to start from.
  const before = useRef<{ state: Flip.FlipState; height: number } | null>(null);

  const tabs: { id: Filter; label: string }[] = [
    { id: "all", label: "All" },
    ...categories,
  ];
  const tiles = () => gsap.utils.toArray<HTMLElement>("[data-tile]", area.current);
  const current = categories.find((c) => c.id === filter);
  const count = items.filter((i) => filter === "all" || i.category === filter).length;

  function choose(next: Filter) {
    if (next === filter) return;
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      before.current = {
        state: Flip.getState(tiles()),
        height: area.current!.offsetHeight,
      };
    }
    setFilter(next);
  }

  useLayoutEffect(() => {
    const was = before.current;
    before.current = null;
    if (!was || !area.current) return;

    const el = area.current;
    const all = tiles();
    gsap.killTweensOf(el);
    gsap.set(el, { clearProps: "height" });
    const height = el.offsetHeight;
    // The tiles' own hover transition would fight the move.
    gsap.set(all, { transition: "none" });

    Flip.from(was.state, {
      duration: 0.5,
      ease: "power3.out",
      absoluteOnLeave: true,
      onEnter: (els) =>
        gsap.fromTo(
          els,
          { autoAlpha: 0, scale: 0.92 },
          { autoAlpha: 1, scale: 1, duration: 0.4, delay: 0.08, ease: "power2.out" },
        ),
      onLeave: (els) =>
        gsap.to(els, { autoAlpha: 0, scale: 0.92, duration: 0.22, ease: "power2.in" }),
      onComplete: () => {
        gsap.set(all, { clearProps: "transition,transform,opacity,visibility" });
      },
    });
    // What's below follows along instead of jumping.
    gsap.fromTo(
      el,
      { height: was.height },
      { height, duration: 0.5, ease: "power3.out", clearProps: "height" },
    );
  }, [filter]);

  return (
    <>
      <div
        className={styles.tabs}
        role="group"
        aria-label="Show"
        style={
          {
            "--count": tabs.length,
            "--index": tabs.findIndex((t) => t.id === filter),
          } as CSSProperties
        }
      >
        <span className={styles.indicator} aria-hidden="true" />
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            className={styles.tab}
            aria-pressed={t.id === filter}
            onClick={() => choose(t.id)}
          >
            {t.id !== "all" && <CategoryIcon category={t.id} size={20} />}
            {t.label}
          </button>
        ))}
      </div>
      <p className="sr-only" role="status">
        {`${count} ${count === 1 ? "photo" : "photos"}`}
      </p>
      <div ref={area}>
        <GalleryGrid items={items} show={filter === "all" ? undefined : filter} />
        {count === 0 && current && (
          <div className={styles.empty}>
            <CategoryIcon category={current.id} size={36} />
            <p>No {current.label.toLowerCase()} photos here yet.</p>
            <Link href={`/services#${current.id}`} className="btn btn-outline">
              See {current.label.toLowerCase()} services
            </Link>
          </div>
        )}
      </div>
    </>
  );
}
