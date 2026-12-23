/*
 * The drawn brow: every hair, where it grows and which way it points before
 * and after lamination.
 *
 * Placed over the brow in public/gallery/brow-lamination-after.jpg, in that
 * photo's own 1000 x 700 pixels, so the drawing can dissolve into it. The
 * brow runs from its head on the right to its tail on the left. If the photo
 * is ever swapped, SPINE and thickness() need to follow the new brow.
 */

export const VIEW = { width: 1000, height: 700 };

export type Hair = {
  /** The hair itself, drawn pointing right from its root. */
  d: string;
  x: number;
  y: number;
  /** Degrees, as it grows and once lifted. */
  before: number;
  after: number;
  /** 0 at the head of the brow, 1 at the tail. */
  along: number;
};

type Point = [x: number, y: number];

const SPINE: [Point, Point, Point, Point] = [
  [604, 158],
  [432, 168],
  [192, 250],
  [172, 452],
];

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

/** A point on the brow's centre line, and the direction it's heading. */
function spine(u: number) {
  const v = 1 - u;
  const [a, b, c, d] = SPINE;
  const at = (i: 0 | 1) =>
    v ** 3 * a[i] + 3 * v * v * u * b[i] + 3 * v * u * u * c[i] + u ** 3 * d[i];
  const slope = (i: 0 | 1) =>
    3 * v * v * (b[i] - a[i]) + 6 * v * u * (c[i] - b[i]) + 3 * u * u * (d[i] - c[i]);
  return { x: at(0), y: at(1), angle: Math.atan2(slope(1), slope(0)) };
}

/** How deep the brow is there: full through the body, fine at the tail. */
function thickness(u: number) {
  const taper = u < 0.5 ? 1 : 1 - ((u - 0.5) / 0.5) ** 1.5;
  return 8 + 62 * taper;
}

/** `side` runs from -1 (top edge) to 1 (the edge nearest the eye). */
function root(u: number, side: number) {
  const s = spine(u);
  const off = (side * thickness(u)) / 2;
  return {
    x: round(s.x + Math.cos(s.angle - Math.PI / 2) * off),
    y: round(s.y + Math.sin(s.angle - Math.PI / 2) * off),
    angle: (s.angle * 180) / Math.PI,
  };
}

/** A fine tapered hair with a slight bend. */
function shape(length: number, bend: number, width: number) {
  const l = round(length);
  const m = round(length * 0.5);
  return `M0 ${-width}Q${m} ${round(bend - width)} ${l} 0Q${m} ${round(bend + width)} 0 ${width}Z`;
}

function growBrow(): Hair[] {
  const random = generator(7);
  const count = 230;
  return Array.from({ length: count }, (_, i) => {
    const along = Math.min(1, (i + random() * 0.8) / count);
    const side = random() * 2 - 1;
    const { x, y, angle } = root(along, side * 0.92);
    // Lifted: up off the line at the head, lying along it by the tail.
    const lift = 46 * (1 - along) ** 1.4 + 9;
    return {
      d: shape(46 + random() * 30 - along * 14, 3 + random() * 5, round(1.5 + random() * 0.7)),
      x,
      y,
      before: round(angle + lift * 0.3 + (random() - 0.5) * 95),
      after: round(angle + lift + (random() - 0.5) * 9),
      along: round(along * 100) / 100,
    };
  });
}

/** Hairs outside the shape, mostly below the arch. */
function growStrays(): Hair[] {
  const random = generator(21);
  const count = 22;
  return Array.from({ length: count }, (_, i) => {
    const along = 0.08 + (0.8 * (i + random() * 0.6)) / count;
    const below = i % 4 !== 0;
    const { x, y, angle } = root(along, below ? 1.5 + random() * 0.8 : -1.5 - random() * 0.4);
    const turn = round(angle + (random() - 0.5) * 80);
    return {
      d: shape(24 + random() * 14, 3, 1.3),
      x,
      y,
      before: turn,
      after: turn,
      along: round(along * 100) / 100,
    };
  });
}

export const brow = growBrow();
export const strays = growStrays();

/** Where the thread passes: just under the brow, head to tail. */
export const threadPath = [0, 0.25, 0.5, 0.75, 1].map((u) => {
  const { x, y } = root(u, 1.7);
  return { x, y };
});

/** Lashes along the closed eye, each a line from the lid. */
export const lashes = Array.from({ length: 17 }, (_, i) => {
  const t = 0.12 + (i / 16) * 0.86;
  const v = 1 - t;
  // The lid: from the inner corner (right) down to the outer one.
  const x = v * v * 592 + 2 * v * t * 500 + t * t * 335;
  const y = v * v * 352 + 2 * v * t * 440 + t * t * 508;
  const length = 26 + 18 * Math.sin(Math.PI * t);
  const lean = 0.25 - t * 0.85;
  return {
    x1: round(x),
    y1: round(y),
    x2: round(x + Math.sin(lean) * length + 6),
    y2: round(y + Math.cos(lean) * length),
  };
});
