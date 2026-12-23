/* Shared by the drawings on the "how it works" pages. */

export type Point = [x: number, y: number];
export type Curve = [Point, Point, Point, Point];

export const round = (n: number) => Math.round(n * 10) / 10;

/** Always the same "random" numbers, so server and browser agree. */
export function generator(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A point along a curve, from 0 at its start to 1 at its end. */
export function pointOn([a, b, c, d]: Curve, t: number): Point {
  const v = 1 - t;
  const at = (i: 0 | 1) =>
    v ** 3 * a[i] + 3 * v * v * t * b[i] + 3 * v * t * t * c[i] + t ** 3 * d[i];
  return [at(0), at(1)];
}

/** The direction it's heading there, in radians. */
function headingOn([a, b, c, d]: Curve, t: number) {
  const v = 1 - t;
  const slope = (i: 0 | 1) =>
    3 * v * v * (b[i] - a[i]) + 6 * v * t * (c[i] - b[i]) + 3 * t * t * (d[i] - c[i]);
  return Math.atan2(slope(1), slope(0));
}

/**
 * Places on a brow, given its centre line (head to tail) and how deep it is
 * along the way. `side` runs from -1 (top edge) to 1 (nearest the eye), and
 * past those for outside it.
 */
export function browPlaces(spine: Curve, thickness: (u: number) => number) {
  return (u: number, side: number) => {
    const [x, y] = pointOn(spine, u);
    const heading = headingOn(spine, u);
    const off = (side * thickness(u)) / 2;
    return {
      x: round(x + Math.cos(heading - Math.PI / 2) * off),
      y: round(y + Math.sin(heading - Math.PI / 2) * off),
      angle: (heading * 180) / Math.PI,
    };
  };
}

/** A fine tapered hair with a slight bend, pointing right from its root. */
export function hairShape(length: number, bend: number, width: number) {
  const l = round(length);
  const m = round(length * 0.5);
  return `M0 ${-width}Q${m} ${round(bend - width)} ${l} 0Q${m} ${round(bend + width)} 0 ${width}Z`;
}

/** Threading's two strands, twisted at 0,0 where they catch the hairs. */
export const THREAD = [
  "M-30 -210C-26 -90 -12 -30 0 0C12 30 60 120 150 190",
  "M40 -205C26 -90 12 -30 0 0C-12 30 10 130 70 215",
];
