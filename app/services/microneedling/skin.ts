/*
 * The drawn slice of skin: its surface, the channels the needles make, and
 * the fibres underneath. A picture of the idea, not to scale.
 */

export const VIEW = { width: 1000, height: 700 };

const round = (n: number) => Math.round(n * 10) / 10;

/** The skin's surface, gently uneven. */
const surfaceAt = (x: number) =>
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

/** One channel per needle per press, drawn down from its own opening. */
export const channels = stamps.flatMap(({ x }, stamp) =>
  needleOffsets.map((offset) => ({
    stamp,
    x: x + offset,
    y: round(surfaceAt(x + offset) - 1),
  })),
);

export const channelShape = "M-6 0 C-4 40 -2 95 0 122 C2 95 4 40 6 0Z";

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
