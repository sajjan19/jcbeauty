"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { GalleryItem } from "@/lib/content";
import { BeforeAfter } from "./before-after";
import styles from "./gallery-grid.module.css";

const OPEN_MS = 420;
const EASE = "cubic-bezier(0.32, 0.72, 0, 1)";
/** The same curve turned round, so played backwards it also starts fast. */
const EASE_BACK = "cubic-bezier(1, 0, 0.68, 0.28)";
/** Closing runs the same animations backwards, a little quicker. */
const CLOSE_RATE = -1.5;

const prefersStill = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * The before and after, opened from a gallery tile.
 *
 * The tile's photo grows out of its place into the large view, then the
 * slider wipes in to show it can be compared. Closing puts it back. It can
 * be closed while still opening: it turns round from wherever it is.
 *
 * Uses the browser's own animations, not a library, because the home page
 * has this too.
 */
export function GalleryLightbox({
  item,
  pair,
  tile,
  onClosed,
}: {
  item: GalleryItem;
  pair: NonNullable<GalleryItem["pair"]>;
  /** The tile it was opened from. */
  tile: HTMLElement;
  onClosed: () => void;
}) {
  // False while the photo is in flight: just the after shot, like the tile.
  const [comparing, setComparing] = useState(prefersStill);
  const overlay = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const flight = useRef<{ parts: Animation[]; width: number; flew: boolean }>({
    parts: [],
    width: 0,
    flew: false,
  });
  const closing = useRef(false);

  useLayoutEffect(() => {
    // Stop the page behind from scrolling, before anything is measured.
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const unlock = () => {
      document.body.style.overflow = previous;
    };
    if (prefersStill()) return unlock;

    const panelEl = panel.current!;
    const stageEl = stage.current!;
    const timing: KeyframeAnimationOptions = { duration: OPEN_MS, easing: EASE, fill: "both" };
    const parts = [
      overlay.current!.animate(
        [{ backgroundColor: "rgba(22, 19, 15, 0)", backdropFilter: "blur(0px)" }, {}],
        timing,
      ),
      panelEl.animate([{ backgroundColor: "rgba(247, 244, 240, 0)" }, {}], timing),
      ...[...panelEl.children]
        .filter((el) => el !== stageEl)
        .map((el) => el.animate([{ opacity: 0 }, { opacity: 0, offset: 0.35 }, {}], timing)),
    ];

    // A panel that has to scroll (a phone on its side) would cut the photo
    // off mid-flight, so there it fades in instead.
    let hideTile: Animation | undefined;
    const fits = panelEl.scrollHeight <= panelEl.clientHeight + 1;
    if (fits) {
      const from = tile.getBoundingClientRect();
      const to = stageEl.getBoundingClientRect();
      const radius = parseFloat(getComputedStyle(tile).borderTopLeftRadius) || 0;
      const scale = Math.max(from.width / to.width, from.height / to.height);
      const x = from.left + from.width / 2 - (to.left + to.width / 2);
      const y = from.top + from.height / 2 - (to.top + to.height / 2);
      // The tile is a square crop of the same shot: start cropped the same.
      const cropX = (to.width - from.width / scale) / 2;
      const cropY = (to.height - from.height / scale) / 2;
      panelEl.style.overflow = "visible";
      hideTile = tile.animate({ opacity: [0, 0] }, { duration: 1, fill: "both" });
      parts.push(
        stageEl.animate(
          [
            {
              transform: `translate(${x}px, ${y}px) scale(${scale})`,
              clipPath: `inset(${cropY}px ${cropX}px round ${radius / scale}px)`,
            },
            { transform: "none", clipPath: "inset(0px 0px round 0px)" },
          ],
          timing,
        ),
      );
    } else {
      parts.push(stageEl.animate([{ opacity: 0 }, {}], timing));
    }

    flight.current = { parts, width: window.innerWidth, flew: fits };
    Promise.all(parts.map((a) => a.finished))
      .then(() => {
        if (closing.current) return;
        panelEl.style.overflow = "";
        setComparing(true);
      })
      .catch(() => {});

    return () => {
      parts.forEach((a) => a.cancel());
      panelEl.style.overflow = "";
      hideTile?.cancel();
      unlock();
    };
  }, [tile]);

  const close = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    const { parts, width, flew } = flight.current;
    // Nothing to play back, or the tile has moved since (phone turned).
    if (parts.length === 0 || width !== window.innerWidth) {
      onClosed();
      return;
    }
    setComparing(false);
    if (flew) panel.current!.style.overflow = "visible";
    parts.forEach((a) => {
      // Mid-flight, a new curve would make it jump: it just turns round.
      if (a.playState === "finished") a.effect?.updateTiming({ easing: EASE_BACK });
      a.playbackRate = CLOSE_RATE;
      a.play();
    });
    Promise.all(parts.map((a) => a.finished)).then(onClosed, onClosed);
  }, [onClosed]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [close]);

  return (
    <div
      ref={overlay}
      className={styles.overlay}
      role="dialog"
      aria-modal="true"
      aria-label={`${item.caption}, before and after`}
      onClick={close}
    >
      {/* Clicks inside the panel shouldn't dismiss it. */}
      <div ref={panel} className={styles.dialog} onClick={(e) => e.stopPropagation()}>
        <div className={styles.dialogHead}>
          <p className={styles.dialogTitle}>{item.caption}</p>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={close}
            aria-label="Close"
            autoFocus
          >
            ✕
          </button>
        </div>

        <div ref={stage} className={styles.stage}>
          <BeforeAfter
            before={pair.before}
            after={pair.after}
            aspect={pair.aspect}
            label={item.caption}
            comparing={comparing}
          />
        </div>
        <p className={styles.compareHint}>
          Drag the handle across the photo to compare.
        </p>
      </div>
    </div>
  );
}
