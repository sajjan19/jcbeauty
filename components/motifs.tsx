/**
 * Small esthetician-themed drawings that animate in: a brow stroke under
 * the home headline, and a line icon per service category. All
 * decorative, so hidden from screen readers. Each path has pathLength="1"
 * so the CSS can "draw" it with a dash offset whatever its real length.
 *
 * Elements with data-animate start when AnimateOnView sees them on screen.
 */
import type { ServiceCategory } from "@/lib/content";
import styles from "./motifs.module.css";

/** A groomed brow arch, drawn under a word on page load. */
export function BrowStroke() {
  return (
    <svg
      className={styles.brow}
      viewBox="0 0 100 20"
      preserveAspectRatio="none"
      aria-hidden
      focusable="false"
    >
      {/* Rises gently, peaks about two thirds along, then tapers down. */}
      <path d="M3 16 C 22 10, 48 4, 70 4 C 82 4, 92 9, 97 14" pathLength={1} />
    </svg>
  );
}

const iconPaths: Record<ServiceCategory, { lines: string[]; dots?: [number, number][] }> = {
  // A microneedling pen, with the dots it leaves on the skin.
  skin: {
    lines: [
      "M17.5 2.5 L21.5 6.5 L12 16 L8 12 Z",
      "M8 12 L12 16",
      "M10 14 L6 18",
    ],
    dots: [
      [3.5, 19],
      [5.5, 21.5],
      [2.5, 22],
    ],
  },
  // A pair of shaped brows, mirrored: each is an upper and a lower edge
  // that meet at the tail, so it reads as a full brow, not a single line.
  brows: {
    lines: [
      "M10.8 12.6 C 8.5 11.4, 6 10.4, 4.2 10.2 C 3 10.1, 2 11, 1.2 12.6",
      "M10.8 14.2 C 8.5 13, 6 12.1, 4.4 11.9 C 3.2 11.8, 2.2 12.1, 1.2 12.6",
      "M10.8 12.6 L 10.8 14.2",
      "M13.2 12.6 C 15.5 11.4, 18 10.4, 19.8 10.2 C 21 10.1, 22 11, 22.8 12.6",
      "M13.2 14.2 C 15.5 13, 18 12.1, 19.6 11.9 C 20.8 11.8, 21.8 12.1, 22.8 12.6",
      "M13.2 12.6 L 13.2 14.2",
    ],
  },
  // An eye with lifted, curled lashes.
  lashes: {
    lines: [
      "M2.5 14 C 7 18.5, 17 18.5, 21.5 14",
      "M2.5 14 C 7 9.5, 17 9.5, 21.5 14",
      "M6 11.6 C 5.4 10, 4.4 9, 3.2 8.6",
      "M9.3 10.5 C 9 8.6, 8.3 7.3, 7.2 6.6",
      "M12.5 10.2 C 12.6 8.2, 12.3 6.8, 11.6 5.8",
      "M15.6 10.6 C 16 8.8, 16.2 7.4, 15.9 6.3",
      "M18.6 11.8 C 19.4 10.4, 20 9.4, 20.2 8.3",
    ],
  },
};

/** A thin gold line icon for a service category, drawn in on scroll. */
export function CategoryIcon({
  category,
  size = 32,
  className,
}: {
  category: ServiceCategory;
  size?: number;
  className?: string;
}) {
  const icon = iconPaths[category];
  return (
    <svg
      className={`${styles.icon} ${className ?? ""}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      data-animate
      aria-hidden
      focusable="false"
    >
      {icon.lines.map((d, i) => (
        <path
          key={d}
          d={d}
          pathLength={1}
          style={{ "--i": i } as React.CSSProperties}
        />
      ))}
      {icon.dots?.map(([cx, cy], i) => (
        <circle
          key={`${cx}-${cy}`}
          cx={cx}
          cy={cy}
          r={0.9}
          style={{ "--i": icon.lines.length + i } as React.CSSProperties}
        />
      ))}
    </svg>
  );
}
