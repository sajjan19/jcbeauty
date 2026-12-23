"use client";

import Image from "next/image";
import { useCallback, useRef, useState } from "react";
import type { GalleryItem, ServiceCategory } from "@/lib/content";
import { isUploaded } from "@/lib/photo-src";
import { GalleryLightbox, type Shot } from "./gallery-lightbox";
import styles from "./gallery-grid.module.css";
import tileStyles from "./gallery-tile.module.css";

export function GalleryGrid({
  items,
  className,
  show,
}: {
  items: GalleryItem[];
  /** Lets the home page lay the same tiles out as a tighter strip. */
  className?: string;
  /** Only this kind of service; the rest stay in the page, hidden. */
  show?: ServiceCategory;
}) {
  const [open, setOpen] = useState<{ shots: Shot[]; start: number } | null>(null);
  const tiles = useRef(new Map<string, HTMLElement>());

  // Back to the photo last looked at, for anyone using a keyboard.
  const closed = useCallback((tile: HTMLElement) => {
    setOpen(null);
    tile.focus({ preventScroll: true });
  }, []);

  /** Opens one photo, with the others on show either side of it. */
  function view(src: string) {
    const shots = items.flatMap((item) => {
      const tile = tiles.current.get(item.src);
      const out = show !== undefined && item.category !== show;
      return item.pair && tile && !out ? [{ item, pair: item.pair, tile }] : [];
    });
    setOpen({ shots, start: shots.findIndex((s) => s.item.src === src) });
  }

  return (
    <>
      <div className={className ?? styles.grid}>
        {items.map((item, i) => {
          const out = show !== undefined && item.category !== show;
          // Only paired items have anything more to show, so only those
          // become buttons — the rest stay plain figures.
          if (!item.pair) {
            return (
              <figure
                key={item.src}
                className={tileStyles.tile}
                data-tile
                data-out={out || undefined}
              >
                <Image
                  src={item.src}
                  alt={item.alt}
                  fill
                  sizes="(max-width: 600px) 50vw, (max-width: 1000px) 33vw, 280px"
                  className={tileStyles.image}
                  style={item.focus ? { objectPosition: item.focus } : undefined}
                  unoptimized={isUploaded(item.src)}
                />
                <figcaption className={tileStyles.caption}>
                  {item.caption}
                </figcaption>
              </figure>
            );
          }

          return (
            <button
              key={item.src}
              ref={(el) => {
                if (el) tiles.current.set(item.src, el);
                else tiles.current.delete(item.src);
              }}
              type="button"
              className={`${tileStyles.tile} ${styles.tileButton}`}
              data-tile
              data-out={out || undefined}
              onClick={() => view(item.src)}
              aria-label={`${item.caption}: view before and after`}
            >
              <Image
                src={item.src}
                alt={item.alt}
                fill
                sizes="(max-width: 600px) 50vw, (max-width: 1000px) 33vw, 280px"
                className={tileStyles.image}
                style={item.focus ? { objectPosition: item.focus } : undefined}
                unoptimized={isUploaded(item.src)}
                priority={i === 0}
              />
              <span className={tileStyles.caption}>
                {item.caption}
                <span className={styles.viewHint}>Compare</span>
              </span>
            </button>
          );
        })}
      </div>

      {open && (
        <GalleryLightbox shots={open.shots} start={open.start} onClosed={closed} />
      )}
    </>
  );
}
