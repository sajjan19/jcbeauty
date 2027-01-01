"use client";

import Image from "next/image";
import { useCallback, useRef, useState } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { GalleryItem } from "@/lib/content";
import { isUploaded } from "@/lib/photo-src";
import { GalleryLightbox, type Shot } from "./gallery-lightbox";
import styles from "./result-stack.module.css";

gsap.registerPlugin(useGSAP, ScrollTrigger);

type Paired = GalleryItem & { pair: NonNullable<GalleryItem["pair"]> };

const SIZES = "(max-width: 759px) 92vw, 540px";

/**
 * Before and afters that pile up: each card stops under the header and the
 * next slides over it. The stopping is plain CSS; GSAP only settles the
 * covered cards back a little. With Reduce Motion on it's an ordinary list.
 */
export function ResultStack({ items }: { items: Paired[] }) {
  const root = useRef<HTMLOListElement>(null);
  const [open, setOpen] = useState<Shot | null>(null);

  const closed = useCallback((tile: HTMLElement) => {
    setOpen(null);
    tile.focus({ preventScroll: true });
  }, []);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference) and (min-height: 480px)", () => {
        const cards = gsap.utils.toArray<HTMLElement>("[data-card]", root.current);
        cards.slice(0, -1).forEach((card, i) => {
          const next = cards[i + 1];
          const stop = () => parseFloat(getComputedStyle(next).top) || 0;
          gsap.to(card.firstElementChild, {
            scale: 1 - 0.02 * (cards.length - 1 - i),
            ease: "none",
            scrollTrigger: {
              // From the next card showing at the bottom to it stopping on top.
              // The list doesn't stick, so it's what gets measured.
              trigger: root.current,
              start: () => `top+=${next.offsetHeight * (i + 1) + gapOf(root.current!) * (i + 1)} bottom`,
              end: () => `top+=${next.offsetHeight * (i + 1) + gapOf(root.current!) * (i + 1)} ${stop()}px`,
              scrub: true,
              invalidateOnRefresh: true,
            },
          });
        });
      });
    },
    { scope: root },
  );

  return (
    <>
      <ol ref={root} className={styles.stack}>
        {items.map((item, i) => (
          <li
            key={item.src}
            data-card
            className={styles.slot}
            style={{ "--i": i } as React.CSSProperties}
          >
            <Card item={item} onOpen={(tile) => setOpen({ item, pair: item.pair, tile })} />
          </li>
        ))}
      </ol>
      {open && <GalleryLightbox shots={[open]} start={0} onClosed={closed} />}
    </>
  );
}

const gapOf = (el: HTMLElement) => parseFloat(getComputedStyle(el).rowGap) || 0;

function Card({ item, onOpen }: { item: Paired; onOpen: (tile: HTMLElement) => void }) {
  const after = useRef<HTMLButtonElement>(null);
  const { pair } = item;
  return (
    <article className={styles.card}>
      <h3 className={styles.name}>{item.caption}</h3>
      <div className={styles.photos}>
        {/* The after is the button; a tap on the before opens the same thing. */}
        <div className={styles.photo} onClick={() => onOpen(after.current!)}>
          <Image
            src={pair.before.src}
            alt={pair.before.alt}
            fill
            sizes={SIZES}
            unoptimized={isUploaded(pair.before.src)}
          />
          <span className={styles.tag}>Before</span>
        </div>
        <button
          ref={after}
          type="button"
          className={styles.photo}
          onClick={() => onOpen(after.current!)}
          aria-label={`${item.caption}: compare before and after`}
        >
          <Image
            src={pair.after.src}
            alt={pair.after.alt}
            fill
            sizes={SIZES}
            unoptimized={isUploaded(pair.after.src)}
          />
          <span className={styles.tag}>After</span>
          <span className={styles.compare}>Compare</span>
        </button>
      </div>
    </article>
  );
}
