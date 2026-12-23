/*
 * The drawn brow: its hairs, the strays around it, and the map of its shape.
 *
 * Placed over the brow in public/gallery/brow-sculpt-tint-after.jpg, in that
 * photo's own 1058 x 750 pixels, so the drawing can dissolve into it. The
 * brow runs from its head on the right to its tail on the left. If the photo
 * is ever swapped, SPINE and thickness() need to follow the new brow.
 */

import { browPlaces, generator, hairShape, round, type Curve } from "../drawing";

export const VIEW = { width: 1058, height: 750 };

const SPINE: Curve = [
  [656, 243],
  [420, 238],
  [225, 225],
  [112, 414],
];

/** Full through the body, fine at the tail. */
const thickness = (u: number) => 8 + 62 * (u < 0.5 ? 1 : 1 - ((u - 0.5) / 0.5) ** 2);

const place = browPlaces(SPINE, thickness);

export type Hair = { d: string; transform: string; along: number };

/** The hairs that stay. They keep their own direction: this isn't a lift. */
export const brow: Hair[] = (() => {
  const random = generator(13);
  const count = 270;
  return Array.from({ length: count }, (_, i) => {
    const along = Math.min(1, (i + random() * 0.8) / count);
    const { x, y, angle } = place(along, (random() * 2 - 1) * 0.86);
    const upright = 62 * (1 - along) ** 4 + 10 * (1 - along);
    const turn = round(angle + upright + (random() - 0.5) * 20);
    return {
      d: hairShape(40 + random() * 24 - along * 8, 3 + random() * 4, round(1.4 + random() * 0.7)),
      transform: `translate(${x} ${y}) rotate(${turn})`,
      along: round(along * 10) / 10,
    };
  });
})();

export type Stray = Hair & { below: boolean };

/** Hairs outside the shape, on both sides of it. */
export const strays: Stray[] = (() => {
  const random = generator(29);
  const count = 44;
  return Array.from({ length: count }, (_, i) => {
    const along = 0.05 + (0.88 * (i + random() * 0.6)) / count;
    const below = i % 3 !== 0;
    const { x, y, angle } = place(along, below ? 1.35 + random() * 0.9 : -1.8 - random() * 0.5);
    return {
      d: hairShape(22 + random() * 14, 3, 1.3),
      transform: `translate(${x} ${y}) rotate(${round(angle + 10 + (random() - 0.5) * 70)})`,
      along: round(along * 100) / 100,
      below,
    };
  });
})();

/** The shape being aimed for. Higher above, as the hairs lean that way. */
export const outline = (() => {
  const steps = Array.from({ length: 21 }, (_, i) => i / 20);
  const edge = (side: number) =>
    steps.map((u) => {
      const { x, y } = place(u, side);
      return `${x},${y}`;
    });
  return `M${edge(-1.65).join(" L")} L${edge(1.12).reverse().join(" L")}Z`;
})();

/** Where the brow starts, arches and ends, measured from beside the nose. */
export const guides = [
  [676, 170],
  [222, 190],
  [78, 392],
].map(([x2, y2]) => ({ x1: 735, y1: 735, x2, y2 }));

/** Where the thread passes: under the brow to its tail, then back above. */
export const threadPath = [
  ...[0, 0.33, 0.66, 1].map((u) => place(u, 1.7)),
  ...[1, 0.66, 0.33, 0].map((u) => place(u, -2)),
].map(({ x, y }) => `translate(${x} ${y})`);

/** Lashes along the closed eye, each a line from the lid. */
export const lashes = Array.from({ length: 19 }, (_, i) => {
  const t = 0.1 + (i / 18) * 0.88;
  const v = 1 - t;
  const x = v * v * 625 + 2 * v * t * 520 + t * t * 305;
  const y = v * v * 466 + 2 * v * t * 578 + t * t * 566;
  const length = 34 + 30 * Math.sin(Math.PI * t);
  const lean = 0.45 - t * 0.75;
  return {
    x1: round(x),
    y1: round(y),
    x2: round(x + Math.sin(lean) * length),
    y2: round(y + Math.cos(lean) * length),
  };
});

export const lid = "M625 466Q520 578 305 566";
export const crease = "M604 420Q470 400 330 500";
