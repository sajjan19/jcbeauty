/*
 * The drawn eye: the lids, and every lash before and after the lift.
 *
 * Placed over the eye in public/gallery/korean-lash-lift-v4-after.jpg, in
 * that photo's own 560 x 440 pixels, so the drawing can dissolve into it.
 * The outer corner is on the left. If the photo is ever swapped, these
 * curves need to follow the new eye.
 */

export const VIEW = { width: 560, height: 440 };

type Point = [x: number, y: number];
type Curve = [Point, Point, Point, Point];

const UPPER_LID: Curve = [
  [124, 245],
  [164, 188],
  [290, 182],
  [351, 242],
];

const BROW: Curve = [
  [404, 96],
  [310, 30],
  [118, 26],
  [44, 140],
];

const path = ([a, b, c, d]: Curve) => `M${a} C${b} ${c} ${d}`;

export const upperLid = path(UPPER_LID);
export const lowerLid = "M124,245 C180,276 290,276 351,242";
/** The open eye, between the two lids. */
export const opening = `${upperLid} C290,276 180,276 124,245Z`;
export const crease = "M126,206 C160,150 290,146 342,222";
export const iris = { cx: 240, cy: 233, r: 40 };

const round = (n: number) => Math.round(n * 10) / 10;

/** Always the same "random" numbers, so server and browser agree. */
function generator(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pointOn([a, b, c, d]: Curve, t: number): Point {
  const v = 1 - t;
  const at = (i: 0 | 1) =>
    v ** 3 * a[i] + 3 * v * v * t * b[i] + 3 * v * t * t * c[i] + t ** 3 * d[i];
  return [at(0), at(1)];
}

/**
 * A tapered lash from its root, through a bend, to its tip. Always written
 * with the same numbers in the same places, so one can turn into another.
 */
function lash([x, y]: Point, bend: Point, tip: Point, width: number) {
  const bx = round(x + bend[0]);
  const by = round(y + bend[1]);
  const end = `${round(x + tip[0])} ${round(y + tip[1])}`;
  return `M ${round(x - width)} ${round(y)} Q ${bx} ${by} ${end} Q ${round(bx + width)} ${by} ${round(x + width)} ${round(y)} Z`;
}

export type Lash = {
  before: string;
  after: string;
  /** 0 at the outer corner, 1 at the inner. */
  along: number;
};

function growLashes(): Lash[] {
  const random = generator(11);
  const count = 54;
  return Array.from({ length: count }, (_, i) => {
    const along = (i + random() * 0.7) / count;
    const root = pointOn(UPPER_LID, 0.02 + along * 0.84);
    const width = 1 + random() * 0.5;
    // Longest just outside the middle, short by the inner corner.
    const length = (0.72 + random() * 0.4) * (52 - 26 * Math.abs(along - 0.3) ** 1.1 - 14 * along);
    // Fanned: out to the side at the outer corner, straight up by the middle.
    const fan = -1.15 + 1.4 * Math.min(1, along * 1.15) ** 0.75 + (random() - 0.5) * 0.16;
    const outward = Math.sin(fan);
    const up = Math.cos(fan);
    const droop = 0.62 + random() * 0.16;
    return {
      // Straight, and pointing down over the eye.
      before: lash(
        root,
        [(outward * 0.42 - 0.06) * length, 0.16 * length],
        [(outward * 0.8 - 0.1) * length, droop * length * (0.7 + 0.35 * along)],
        width,
      ),
      // Out from the lid first, then curled up.
      after: lash(
        root,
        [(outward * 0.62 - 0.12) * length, -0.28 * length * up],
        [outward * length, -length * Math.max(0.42, up)],
        width,
      ),
      along: round(along * 10) / 10,
    };
  });
}

export const lashes = growLashes();

/** The brow above, only sketched in: it isn't what's being treated. */
export const browHairs = (() => {
  const random = generator(5);
  const count = 120;
  return Array.from({ length: count }, (_, i) => {
    const t = (i + random()) / count;
    const [x, y] = pointOn(BROW, t);
    const deep = 26 * (1 - Math.max(0, t - 0.45) ** 1.2 * 1.7);
    const off = (random() - 0.5) * deep;
    const angle = Math.PI + 1.05 * (1 - t) - 0.95 * t ** 2;
    const length = 22 - 6 * t;
    return {
      x1: round(x),
      y1: round(y + off),
      x2: round(x + Math.cos(angle) * length),
      y2: round(y + off + Math.sin(angle) * length),
    };
  });
})();
