"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { isUploaded } from "@/lib/photo-src";
import styles from "./before-after.module.css";

/** One leg of the handle's own movement: where to, and how long it takes. */
type Leg = [to: number, ms: number];

const WIPE_IN: Leg[] = [[50, 550]];
/** The first time, it swings past the middle and back: "you can drag this". */
const WIPE_IN_AND_NUDGE: Leg[] = [
  [66, 600],
  [40, 480],
  [50, 380],
];
const WIPE_OUT: Leg[] = [[0, 200]];

/** Whether the nudge has been seen since the page was opened. */
let nudged = false;

/**
 * Drag-to-compare: the after photo sits underneath and the before is clipped
 * over it, so moving the handle wipes between them.
 *
 * The control itself is a range input stretched over the whole image at zero
 * opacity. That gets mouse, touch and keyboard for free, which a hand-rolled
 * pointer handler wouldn't — arrow keys nudge it and the handle we draw
 * follows the value.
 */
export function BeforeAfter({
  before,
  after,
  label,
  aspect = 1,
  comparing = true,
}: {
  before: { src: string; alt: string };
  after: { src: string; alt: string };
  label: string;
  /** Width over height of the two shots. Square unless told otherwise. */
  aspect?: number;
  /**
   * False shows only the after shot, with no handle. Turning it true wipes
   * the before in, with a nudge either side of the middle the first time.
   */
  comparing?: boolean;
}) {
  const [pos, setPos] = useState(comparing ? 50 : 0);
  const current = useRef(pos);
  const frame = useRef(0);

  const move = (to: number) => {
    current.current = to;
    setPos(to);
  };

  useEffect(() => {
    if (current.current === (comparing ? 50 : 0)) return;
    const legs = !comparing ? WIPE_OUT : nudged ? WIPE_IN : WIPE_IN_AND_NUDGE;
    let leg = 0;
    let from = current.current;
    let start: number | null = null;
    const tick = (now: number) => {
      start ??= now;
      const [to, ms] = legs[leg];
      const t = Math.min(1, (now - start) / ms);
      // Between legs it turns gently; the last one eases to a stop.
      const eased = legs.length === 1 ? 1 - (1 - t) ** 3 : (1 - Math.cos(Math.PI * t)) / 2;
      move(from + (to - from) * eased);
      if (t === 1) {
        leg += 1;
        from = to;
        start = now;
      }
      if (leg < legs.length) frame.current = requestAnimationFrame(tick);
      else if (comparing) nudged = true;
    };
    frame.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame.current);
  }, [comparing]);

  return (
    <div
      className={styles.compare}
      data-plain={!comparing || undefined}
      style={
        { "--pos": `${pos}%`, "--ratio": String(aspect) } as CSSProperties
      }
    >
      <Image
        src={after.src}
        alt={after.alt}
        fill
        sizes="(max-width: 760px) 90vw, 900px"
        className={styles.img}
        priority
        unoptimized={isUploaded(after.src)}
      />

      <div className={styles.beforeClip}>
        <Image
          src={before.src}
          alt={before.alt}
          fill
          sizes="(max-width: 760px) 90vw, 900px"
          className={styles.img}
          unoptimized={isUploaded(before.src)}
        />
      </div>

      <input
        type="range"
        min={0}
        max={100}
        step={0.1}
        value={pos}
        onChange={(e) => {
          // A drag takes over from the wipe.
          cancelAnimationFrame(frame.current);
          nudged = true;
          move(Number(e.target.value));
        }}
        className={styles.range}
        aria-label={`${label}: drag to compare before and after`}
      />

      <span className={styles.divider} aria-hidden>
        <span className={styles.handle} />
      </span>

      <span className={`${styles.tag} ${styles.tagBefore}`} aria-hidden>
        Before
      </span>
      <span className={`${styles.tag} ${styles.tagAfter}`} aria-hidden>
        After
      </span>
    </div>
  );
}
