/**
 * A heading that always stays on one line: full size when it fits, and
 * scaled down just enough when it wouldn't (on phones, mostly).
 *
 * The heading's width is worked out here from Playfair Display's character
 * widths, so the size is right from the first paint with no measuring in
 * the browser and nothing jumps. CSS then picks the smaller of the normal
 * size and the size that fills the available width (see .fit-line).
 */

// Advance widths of Playfair Display Regular, in ems, measured in the browser.
const widths: Record<string, number> = {
  " ": 0.249,
  "!": 0.262,
  '"': 0.298,
  "#": 0.637,
  $: 0.523,
  "%": 0.742,
  "&": 0.837,
  "'": 0.189,
  "(": 0.294,
  ")": 0.294,
  "*": 0.492,
  "+": 0.587,
  ",": 0.261,
  "-": 0.499,
  ".": 0.252,
  "/": 0.372,
  ":": 0.266,
  ";": 0.285,
  "?": 0.459,
  "@": 0.878,
  "0": 0.6,
  "1": 0.37,
  "2": 0.479,
  "3": 0.451,
  "4": 0.494,
  "5": 0.415,
  "6": 0.517,
  "7": 0.406,
  "8": 0.52,
  "9": 0.509,
  A: 0.63,
  B: 0.623,
  C: 0.688,
  D: 0.723,
  E: 0.609,
  F: 0.569,
  G: 0.703,
  H: 0.757,
  I: 0.339,
  J: 0.326,
  K: 0.655,
  L: 0.588,
  M: 0.871,
  N: 0.706,
  O: 0.741,
  P: 0.585,
  Q: 0.741,
  R: 0.648,
  S: 0.54,
  T: 0.621,
  U: 0.682,
  V: 0.63,
  W: 0.905,
  X: 0.634,
  Y: 0.591,
  Z: 0.594,
  a: 0.498,
  b: 0.563,
  c: 0.486,
  d: 0.581,
  e: 0.506,
  f: 0.332,
  g: 0.528,
  h: 0.588,
  i: 0.293,
  j: 0.267,
  k: 0.55,
  l: 0.286,
  m: 0.888,
  n: 0.597,
  o: 0.548,
  p: 0.581,
  q: 0.563,
  r: 0.445,
  s: 0.447,
  t: 0.354,
  u: 0.581,
  v: 0.489,
  w: 0.77,
  x: 0.519,
  y: 0.504,
  z: 0.476,
  "’": 0.245,
  "‘": 0.248,
  "“": 0.418,
  "”": 0.415,
  "—": 0.862,
  "–": 0.571,
  "·": 0.264,
  é: 0.506,
};

/** Roughly the average, for any character not in the table. */
const fallback = 0.55;

/** How wide text is in Playfair Display, in ems, with a little to spare. */
export function textWidthEm(text: string) {
  let em = 0;
  for (const char of text) em += widths[char] ?? fallback;
  return Math.ceil(em * 1.03 * 100) / 100;
}

type HeadingTag = "h1" | "h2" | "h3";

export function FitHeading({
  as: Tag = "h2",
  children,
  className,
  id,
}: {
  as?: HeadingTag;
  children: string;
  className?: string;
  id?: string;
}) {
  return (
    <Tag id={id} className={`fit-heading ${className ?? ""}`}>
      <span
        className="fit-line"
        style={{ "--fit": textWidthEm(children) } as React.CSSProperties}
      >
        {children}
      </span>
    </Tag>
  );
}
