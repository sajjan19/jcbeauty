"use client";

import Image from "next/image";
import { useCallback, useState } from "react";
import type { GalleryItem, ServiceCategory } from "@/lib/content";
import { GalleryLightbox } from "./gallery-lightbox";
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
  const [open, setOpen] = useState<{ item: GalleryItem; tile: HTMLElement } | null>(null);

  // Back to the tile it came from, for anyone using a keyboard.
  const closed = useCallback(() => {
    setOpen(null);
    open?.tile.focus({ preventScroll: true });
  }, [open]);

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
              type="button"
              className={`${tileStyles.tile} ${styles.tileButton}`}
              data-tile
              data-out={out || undefined}
              onClick={(e) => setOpen({ item, tile: e.currentTarget })}
              aria-label={`${item.caption}: view before and after`}
            >
              <Image
                src={item.src}
                alt={item.alt}
                fill
                sizes="(max-width: 600px) 50vw, (max-width: 1000px) 33vw, 280px"
                className={tileStyles.image}
                style={item.focus ? { objectPosition: item.focus } : undefined}
                priority={i === 0}
              />
              <span className={tileStyles.caption}>
                {item.caption}
                <span className={styles.viewHint}>Tap to compare</span>
              </span>
            </button>
          );
        })}
      </div>

      {open?.item.pair && (
        <GalleryLightbox
          item={open.item}
          pair={open.item.pair}
          tile={open.tile}
          onClosed={closed}
        />
      )}
    </>
  );
}
