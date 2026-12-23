/*
 * The drawn slice of skin, for the skin treatments: its surface, the channels
 * needles make, the fibres underneath, and the pen that works across it. A picture of the idea, not to scale.
 */

import type gsap from "gsap";
import { generator, round } from "./drawing";

export const VIEW = { width: 1000, height: 700 };

/** The skin's surface, gently uneven. */
export const surfaceAt = (x: number) =>
  round(312 + 7 * Math.sin(x / 61) + 5 * Math.sin(x / 27 + 1));

const along = (shift: number) =>
  Array.from({ length: 52 }, (_, i) => {
    const x = i * 20 - 10;
    return `${x},${round(surfaceAt(x) + shift)}`;
  }).join(" L");

/** Where the outer layer of skin meets the deeper one. */
const boundary = Array.from({ length: 52 }, (_, i) => {
  const x = 1010 - i * 20;
  return `${x},${round(402 + 12 * Math.sin(x / 34))}`;
}).join(" L");

export const outerLayer = `M${along(0)} L${boundary}Z`;
export const deepLayer = `M${boundary} L-10,710 L1010,710Z`;
/** A line resting on the surface, for the cream and the serum. */
export const onSurface = (lift: number) => `M${along(-lift)}`;

/** Each place the pen presses down, left to right. */
export const stamps = [180, 340, 500, 660, 820].map((x) => ({ x, y: surfaceAt(x) }));

export const needleOffsets = [-52, -26, 0, 26, 52];
export const NEEDLE_LENGTH = 128;

export const at = (x: number, y: number) => `translate(${x} ${y})`;

/** The pen just clear of the skin, and out of the picture. */
const RAISED = 150;
const AWAY = 700;
export const penStart = at(stamps[0].x, stamps[0].y - AWAY);

/** When each press lands. The third is held while its step is read. */
const PRESSES = [0.42, 0.62, 0.82, 1.24, 1.4];

/** Presses the pen across the skin and away, calling `onLand` each time. */
export function pressAcross(
  tl: gsap.core.Timeline,
  onLand: (stamp: number, time: number) => void,
) {
  stamps.forEach(({ x, y }, i) => {
    const land = PRESSES[i];
    if (i > 0) {
      const from = stamps[i - 1];
      tl.to("[data-pen]", { attr: { transform: at(from.x, from.y - RAISED) }, duration: 0.05 }, land - 0.15);
      tl.to("[data-pen]", { attr: { transform: at(x, y - RAISED) }, duration: 0.05 }, land - 0.1);
    }
    const drop = i ? 0.05 : 0.14;
    tl.to("[data-pen]", { attr: { transform: at(x, y) }, duration: drop }, land - drop);
    onLand(i, land);
  });
  const end = stamps[stamps.length - 1];
  tl.to("[data-pen]", { attr: { transform: at(end.x, end.y - AWAY) }, duration: 0.14 }, 1.45);
}

/** One channel per needle per press, drawn down from its own opening. */
export const channels = stamps.flatMap(({ x }, stamp) =>
  needleOffsets.map((offset) => ({
    stamp,
    x: x + offset,
    y: round(surfaceAt(x + offset) - 1),
  })),
);

export const channelShape = "M-6 0 C-4 40 -2 95 0 122 C2 95 4 40 6 0Z";

/** Collagen: loose strands lying roughly level in the deeper layer. */
function strands(count: number, seed: number) {
  const random = generator(seed);
  return Array.from({ length: count }, (_, i) => {
    const x = ((i + random() * 0.8) / count) * 960 - 40;
    const y = 462 + random() * 150;
    const length = 130 + random() * 110;
    const wave = 10 + random() * 16;
    const tilt = (random() - 0.5) * 40;
    return `M${round(x)} ${round(y)} q${round(length / 4)} ${round(-wave)} ${round(length / 2)} ${round(tilt / 2)} t${round(length / 2)} ${round(tilt / 2)}`;
  });
}

export const fibres = strands(9, 3);
export const newFibres = strands(20, 8);
