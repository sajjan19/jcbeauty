"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { lockScroll } from "@/lib/scroll-lock";
import type { GalleryItem } from "@/lib/content";
import { isUploaded } from "@/lib/photo-src";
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

/** One photo that can be opened, and the tile it belongs to. */
export type Shot = {
  item: GalleryItem;
  pair: NonNullable<GalleryItem["pair"]>;
  tile: HTMLElement;
};

/** The large photo's journey: from its place in the grid to full size. */
function flightPath(tile: HTMLElement, stage: HTMLElement): Keyframe[] {
  const from = tile.getBoundingClientRect();
  const to = stage.getBoundingClientRect();
  const radius = parseFloat(getComputedStyle(tile).borderTopLeftRadius) || 0;
  const scale = Math.max(from.width / to.width, from.height / to.height);
  const x = from.left + from.width / 2 - (to.left + to.width / 2);
  const y = from.top + from.height / 2 - (to.top + to.height / 2);
  // The tile is a square crop of the same shot: start cropped the same.
  const cropX = (to.width - from.width / scale) / 2;
  const cropY = (to.height - from.height / scale) / 2;
  return [
    {
      transform: `translate(${x}px, ${y}px) scale(${scale})`,
      clipPath: `inset(${cropY}px ${cropX}px round ${radius / scale}px)`,
    },
    { transform: "none", clipPath: "inset(0px 0px round 0px)" },
  ];
}

const hide = (tile: HTMLElement) =>
  tile.animate({ opacity: [0, 0] }, { duration: 1, fill: "both" });

/**
 * The before and after, opened from a gallery tile.
 *
 * The tile's photo grows out of its place into the large view, then the
 * slider wipes in to show it can be compared. Closing puts it back. It can
 * be closed while still opening: it turns round from wherever it is. After
 * moving to another photo, it closes into that photo's tile.
 *
 * Uses the browser's own animations, not a library, because the home page
 * has this too.
 */
export function GalleryLightbox({
  shots,
  start,
  onClosed,
}: {
  shots: Shot[];
  /** Which of them was tapped. */
  start: number;
  /** Gets the tile of the photo that was showing. */
  onClosed: (tile: HTMLElement) => void;
}) {
  const [index, setIndex] = useState(start);
  // Which way the last move went; 0 until there's been one.
  const [direction, setDirection] = useState(0);
  const { item, pair, tile } = shots[index];
  const opener = shots[start].tile;
  const many = shots.length > 1;
  // One shape for every photo, so the buttons don't move from one to the
  // next. The squarest of them, so only the sides are ever trimmed.
  const aspect = Math.min(...shots.map((s) => s.pair.aspect ?? 1));
  // False while the photo is in flight: just the after shot, like the tile.
  const [comparing, setComparing] = useState(prefersStill);
  const overlay = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const flight = useRef<{
    parts: Animation[];
    width: number;
    flew: boolean;
    hidden?: Animation;
  }>({ parts: [], width: 0, flew: false });
  const closing = useRef(false);

  useLayoutEffect(() => {
    // Stop the page behind from scrolling, before anything is measured.
    const unlock = lockScroll();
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
    const fits = panelEl.scrollHeight <= panelEl.clientHeight + 1;
    if (fits) {
      const path = flightPath(opener, stageEl);
      panelEl.style.overflow = "visible";
      parts.push(stageEl.animate(path, timing));
    } else {
      parts.push(stageEl.animate([{ opacity: 0 }, {}], timing));
    }

    const trip = {
      parts,
      width: window.innerWidth,
      flew: fits,
      hidden: fits ? hide(opener) : undefined,
    };
    flight.current = trip;
    Promise.all(parts.map((a) => a.finished))
      .then(() => {
        if (closing.current) return;
        panelEl.style.overflow = "";
        setComparing(true);
      })
      .catch(() => {});

    return () => {
      trip.parts.forEach((a) => a.cancel());
      panelEl.style.overflow = "";
      trip.hidden?.cancel();
      unlock();
    };
  }, [opener]);

  const go = useCallback(
    (by: number) => {
      if (closing.current || shots.length < 2) return;
      // Moving on before it has finished opening: land it first.
      flight.current.parts.forEach((a) => a.finish());
      setDirection(by);
      setIndex((i) => (i + by + shots.length) % shots.length);
    },
    [shots.length],
  );

  const close = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    const trip = flight.current;
    const { parts, width, flew } = trip;
    // Nothing to play back, or the tile has moved since (phone turned).
    if (parts.length === 0 || width !== window.innerWidth) {
      onClosed(tile);
      return;
    }
    // It goes home to the photo on show, which may not be the one tapped.
    if (flew && tile !== opener) {
      const stageEl = stage.current!;
      parts.pop()!.cancel();
      tile.scrollIntoView({ block: "nearest", behavior: "instant" });
      const back = stageEl.animate(flightPath(tile, stageEl), {
        duration: OPEN_MS,
        easing: EASE,
        fill: "both",
      });
      back.finish();
      parts.push(back);
      trip.hidden?.cancel();
      trip.hidden = hide(tile);
    }
    setComparing(false);
    if (flew) panel.current!.style.overflow = "visible";
    parts.forEach((a) => {
      // Mid-flight, a new curve would make it jump: it just turns round.
      if (a.playState === "finished") a.effect?.updateTiming({ easing: EASE_BACK });
      a.playbackRate = CLOSE_RATE;
      a.play();
    });
    Promise.all(parts.map((a) => a.finished)).then(
      () => onClosed(tile),
      () => onClosed(tile),
    );
  }, [onClosed, opener, tile]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      // On the slider itself, the arrow keys move the slider.
      const sliding = e.target instanceof HTMLInputElement;
      if (e.key === "ArrowLeft" && !sliding) go(-1);
      if (e.key === "ArrowRight" && !sliding) go(1);
      if (e.key === "Tab") {
        // Keep the keyboard in here, not on the page behind.
        const stops = panel.current!.querySelectorAll<HTMLElement>("button, input, a");
        const edge = e.shiftKey ? stops[0] : stops[stops.length - 1];
        if (document.activeElement === edge) {
          e.preventDefault();
          (e.shiftKey ? stops[stops.length - 1] : stops[0]).focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [close, go]);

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
          <p className={styles.dialogTitle} aria-live="polite">
            {item.caption}
          </p>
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
          <div
            key={item.src}
            className={direction ? styles.shotIn : undefined}
            style={{ "--from": `${direction * 16}px` } as React.CSSProperties}
          >
            <BeforeAfter
              before={pair.before}
              after={pair.after}
              aspect={aspect}
              label={item.caption}
              comparing={comparing}
            />
          </div>
        </div>
        <p className={styles.compareHint}>
          Drag the handle across the photo to compare.
        </p>

        <div className={styles.dialogFoot}>
          {many && (
            <div className={styles.pager}>
              <button
                type="button"
                className={styles.closeBtn}
                onClick={() => go(-1)}
                aria-label="Previous photo"
              >
                <Chevron />
              </button>
              <span className={styles.pagerCount}>
                {index + 1} of {shots.length}
              </span>
              <button
                type="button"
                className={styles.closeBtn}
                onClick={() => go(1)}
                aria-label="Next photo"
              >
                <Chevron next />
              </button>
            </div>
          )}
          <Link
            href={`/book?service=${item.service}`}
            className={`btn ${styles.bookThis}`}
            aria-label={`Book this: ${item.caption}`}
          >
            Book this
          </Link>
        </div>

        {/* The photos either side, fetched early so moving on is instant. */}
        {many && comparing && (
          <div hidden>
            {[1, shots.length - 1].flatMap((by) => {
              const next = shots[(index + by) % shots.length].pair;
              return [next.after, next.before].map((shot) => (
                <Image
                  key={`${by}${shot.src}`}
                  src={shot.src}
                  alt=""
                  width={900}
                  height={900}
                  sizes="(max-width: 760px) 90vw, 900px"
                  loading="eager"
                  unoptimized={isUploaded(shot.src)}
                />
              ));
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function Chevron({ next = false }: { next?: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d={next ? "M9 5l7 7-7 7" : "M15 5l-7 7 7 7"}
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
