"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
import type { ServiceCategory } from "@/lib/content";
import { CategoryIcon } from "@/components/motifs";
import styles from "./page.module.css";

type Guide = {
  category: ServiceCategory;
  label: string;
  before: string[];
  after: string[];
};
type Phase = "before" | "after";

const PHASES: { id: Phase; label: string; title: string }[] = [
  { id: "before", label: "Before", title: "Before your appointment" },
  { id: "after", label: "After", title: "After your appointment" },
];

/**
 * One service and one stage at a time, so a brow client reads the five
 * points that apply to them rather than scrolling past forty.
 *
 * The choice lives in the address (#brows, #lashes-after), so the FAQ and
 * emails can link straight to the right list and a shared link opens it.
 */
export function CareTabs({ guides }: { guides: Guide[] }) {
  const [category, setCategory] = useState<ServiceCategory>(guides[0].category);
  const [phase, setPhase] = useState<Phase>("before");
  // Off for the first paint, so arriving at #lashes doesn't slide over from
  // Skin; on from then on.
  const [ready, setReady] = useState(false);
  const rootRef = useRef<HTMLElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // Arriving at #brows or #skin-after (or following one later) opens that
  // list and brings it into view.
  useEffect(() => {
    const fromHash = () => {
      const hash = decodeURIComponent(window.location.hash.slice(1));
      if (hash === "aftercare") {
        setPhase("after");
      } else {
        const [cat, stage] = hash.split("-");
        const match = guides.find((g) => g.category === cat);
        if (!match) return;
        setCategory(match.category);
        setPhase(stage === "after" ? "after" : "before");
      }
      rootRef.current?.scrollIntoView({ block: "start" });
    };
    fromHash();
    const frame = requestAnimationFrame(() => setReady(true));
    window.addEventListener("hashchange", fromHash);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", fromHash);
    };
  }, [guides]);

  // Keep the address in step without jumping the page. The address is
  // read back for whichever half isn't changing: it updates at once, where
  // state from this render could be a tap behind.
  const choose = (next: { category?: ServiceCategory; phase?: Phase }) => {
    const [cat, stage] = decodeURIComponent(
      window.location.hash.slice(1),
    ).split("-");
    const known = guides.find((g) => g.category === cat)?.category;
    const c = next.category ?? known ?? category;
    const p =
      next.phase ??
      (known ? (stage === "after" ? "after" : "before") : phase);
    setCategory(c);
    setPhase(p);
    history.replaceState(null, "", p === "after" ? `#${c}-after` : `#${c}`);
  };

  // Arrow keys move between the service tabs, as tabs should.
  const onTabKey = (e: KeyboardEvent, index: number) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = (index + step + guides.length) % guides.length;
    choose({ category: guides[next].category });
    tabRefs.current[next]?.focus();
  };

  const guide = guides.find((g) => g.category === category) ?? guides[0];
  const tabIndex = Math.max(
    0,
    guides.findIndex((g) => g.category === category),
  );
  const phaseIndex = phase === "before" ? 0 : 1;
  const current = PHASES.find((p) => p.id === phase)!;
  const items = phase === "before" ? guide.before : guide.after;

  return (
    <section id="care" ref={rootRef} className={styles.care}>
      <div
        className={styles.tabs}
        role="tablist"
        aria-label="Service"
        data-ready={ready || undefined}
        style={
          {
            "--count": guides.length,
            "--index": tabIndex,
          } as CSSProperties
        }
      >
        {/* The black highlight, sliding to whichever tab is chosen. */}
        <span className={styles.tabIndicator} aria-hidden="true" />
        {guides.map((g, i) => {
          const selected = g.category === category;
          return (
            <button
              key={g.category}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`tab-${g.category}`}
              aria-selected={selected}
              aria-controls="care-panel"
              tabIndex={selected ? 0 : -1}
              className={styles.tab}
              onClick={() => choose({ category: g.category })}
              onKeyDown={(e) => onTabKey(e, i)}
            >
              <CategoryIcon category={g.category} size={20} />
              {g.label}
            </button>
          );
        })}
      </div>

      <div
        id="care-panel"
        role="tabpanel"
        aria-labelledby={`tab-${category}`}
        className={styles.block}
      >
        <div
          className={styles.phaseSwitch}
          role="group"
          aria-label="When"
          data-ready={ready || undefined}
          style={{ "--index": phaseIndex } as CSSProperties}
        >
          <span className={styles.phaseIndicator} aria-hidden="true" />
          {PHASES.map((p) => (
            <button
              key={p.id}
              type="button"
              aria-pressed={p.id === phase}
              className={styles.phaseButton}
              onClick={() => choose({ phase: p.id })}
            >
              {p.label}
            </button>
          ))}
        </div>

        <h2 className={styles.guideTitle}>{current.title}</h2>
        <ul className={styles.checkList}>
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>

        {phase === "before" ? (
          <button
            type="button"
            className={styles.nextLink}
            onClick={() => choose({ phase: "after" })}
          >
            Next: after your appointment
          </button>
        ) : (
          <p className={styles.careNote}>
            The first 24 hours after your appointment are especially important
            for protecting your results.
          </p>
        )}
      </div>
    </section>
  );
}
