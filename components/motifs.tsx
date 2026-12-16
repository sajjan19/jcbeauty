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

const iconPaths: Record<ServiceCategory, DrawnIconShape> = {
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

type DrawnIconShape = { lines: string[]; dots?: [number, number][] };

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
  return <DrawnIcon shape={iconPaths[category]} size={size} className={className} />;
}

/** Circles as paths, so they draw in like the lines do. */
const ring = (cx: number, cy: number, r: number) =>
  `M${cx - r} ${cy} a${r} ${r} 0 1 0 ${r * 2} 0 a${r} ${r} 0 1 0 ${-r * 2} 0`;

const policyPaths = {
  // A banknote, for the deposit.
  deposit: {
    lines: ["M3 7 H21 V17 H3 Z", ring(12, 12, 2.6), "M6 10 V14", "M18 10 V14"],
  },
  // A clock, for running late.
  late: {
    lines: [ring(12, 12, 8.5), "M12 7.5 V12 L15 14"],
  },
  // A calendar page with a cross, for cancelling or rescheduling.
  cancellation: {
    lines: [
      "M4 6 H20 V20 H4 Z",
      "M4 10 H20",
      "M8 3.5 V7.5",
      "M16 3.5 V7.5",
      "M10 13 L14 17",
      "M14 13 L10 17",
    ],
  },
  // A wallet, for paying by e-transfer or cash.
  payment: {
    lines: [
      "M3 8 H19 Q21 8 21 10 V18.5 Q21 20.5 19 20.5 H5 Q3 20.5 3 18.5 Z",
      "M4 8 L15.5 4 L17 8",
      "M16 12.5 H21 V16 H16 Q14.3 16 14.3 14.25 Q14.3 12.5 16 12.5 Z",
    ],
    dots: [[16.4, 14.25]],
  },
} satisfies Record<string, DrawnIconShape>;

export type PolicyKind = keyof typeof policyPaths;

/** Picks the policy icon from its title ("Late policy" → late), if any. */
export function policyKind(title: string): PolicyKind | undefined {
  const t = title.toLowerCase();
  if (t.includes("deposit")) return "deposit";
  if (t.includes("late")) return "late";
  if (t.includes("cancel") || t.includes("reschedul")) return "cancellation";
  if (t.includes("pay")) return "payment";
  return undefined;
}

/** A thin gold line icon for a booking policy, drawn in on scroll. */
export function PolicyIcon({
  kind,
  size = 28,
  className,
}: {
  kind: PolicyKind;
  size?: number;
  className?: string;
}) {
  return <DrawnIcon shape={policyPaths[kind]} size={size} className={className} />;
}

const extraPaths = {
  // A speech bubble, for the consultation.
  consult: {
    lines: [
      "M4.5 4.5 H19.5 Q21 4.5 21 6 V14.5 Q21 16 19.5 16 H10 L6 19.5 V16 H4.5 Q3 16 3 14.5 V6 Q3 4.5 4.5 4.5 Z",
    ],
    dots: [
      [8, 10.3],
      [12, 10.3],
      [16, 10.3],
    ],
  },
  // A shaped brow over a measuring line, marked where it starts, peaks
  // and ends: the brow mapped to the face.
  plan: {
    lines: [
      "M3 10.5 C 7 7, 13 5.6, 16.5 6 C 18.7 6.3, 20.4 7.6, 21.5 9.5",
      "M3 11.8 C 7 9.2, 13 8, 16.5 8.2 C 18.7 8.4, 20.4 8.9, 21.5 9.5",
      "M3 10.5 L 3 11.8",
      "M3 17.5 H21.5",
      "M3.5 15.5 V19.5",
      "M15.5 15.5 V19.5",
      "M21 15.5 V19.5",
    ],
  },
  // Tweezers, for the service itself.
  service: {
    lines: [
      "M20.5 3.5 L11.5 11 L4.5 19.5",
      "M20.5 3.5 L13.5 13 L5.5 20.5",
    ],
    dots: [[3.2, 21.6]],
  },
  // A serum bottle with its dropper, and a drop, for aftercare.
  aftercare: {
    lines: [
      "M7 12.5 Q7 10.5 9 10.5 H15 Q17 10.5 17 12.5 V19.5 Q17 21 15.5 21 H8.5 Q7 21 7 19.5 Z",
      "M7 15 H17",
      "M9.8 10.5 V8.3 H14.2 V10.5",
      "M10.7 8.3 V6.4 C 9.6 5.2, 10 2.6, 12 2.6 C 14 2.6, 14.4 5.2, 13.3 6.4 V8.3",
      "M20 13 Q21.6 15.2 20 16.5 Q18.4 15.2 20 13 Z",
    ],
  },
  // A calendar, for booking.
  calendar: {
    lines: ["M4 6 H20 V20 H4 Z", "M4 10 H20", "M8 3.5 V7.5", "M16 3.5 V7.5"],
    dots: [
      [8, 13.5],
      [12, 13.5],
      [16, 13.5],
      [8, 17],
      [12, 17],
    ],
  },
  // A map pin, for the studio's location.
  pin: {
    lines: [
      "M12 21.5 C 12 21.5, 5 14.8, 5 9.5 A7 7 0 0 1 19 9.5 C 19 14.8, 12 21.5, 12 21.5 Z",
      ring(12, 9.5, 2.5),
    ],
  },
  // A tick in a circle: booking received.
  booked: {
    lines: [ring(12, 12, 9), "M7.8 12.4 L10.7 15.2 L16.4 9.2"],
  },
  // A brow over an open, lashed eye: a large background flourish.
  browAndEye: {
    lines: [
      "M2.5 7.5 C 7 3.8, 14 3, 21.5 6",
      "M3.5 16 C 7.5 20, 16.5 20, 20.5 16",
      "M3.5 16 C 7.5 12, 16.5 12, 20.5 16",
      ring(12, 16, 2.2),
      "M6.6 13.9 C 6.1 12.6, 5.3 11.8, 4.3 11.4",
      "M9.6 12.9 C 9.3 11.4, 8.7 10.4, 7.8 9.8",
      "M12.6 12.6 C 12.7 11, 12.4 9.9, 11.8 9",
      "M15.4 12.9 C 15.8 11.5, 16 10.4, 15.8 9.5",
      "M18.2 14 C 18.9 12.9, 19.4 12, 19.6 11.1",
    ],
  },
} satisfies Record<string, DrawnIconShape>;

export type LineIconName = keyof typeof extraPaths;

/** One of the other drawn line icons (steps, calendar, pin, booked). */
export function LineIcon({
  name,
  size = 28,
  large = false,
  className,
}: {
  name: LineIconName;
  size?: number;
  /** For big decorative use: a hairline stroke and a slower draw. */
  large?: boolean;
  className?: string;
}) {
  return (
    <DrawnIcon
      shape={extraPaths[name]}
      size={size}
      className={`${large ? `${styles.fine} ${styles.slow}` : ""} ${className ?? ""}`}
    />
  );
}

function DrawnIcon({
  shape,
  size,
  className,
}: {
  shape: DrawnIconShape;
  size: number;
  className?: string;
}) {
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
      {shape.lines.map((d, i) => (
        <path
          key={d}
          d={d}
          pathLength={1}
          style={{ "--i": i } as React.CSSProperties}
        />
      ))}
      {shape.dots?.map(([cx, cy], i) => (
        <circle
          key={`${cx}-${cy}`}
          cx={cx}
          cy={cy}
          r={0.9}
          style={{ "--i": shape.lines.length + i } as React.CSSProperties}
        />
      ))}
    </svg>
  );
}
