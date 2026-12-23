"use client";

import gsap from "gsap";
import type { TreatmentStep } from "@/lib/content";
import { TreatmentStory } from "../treatment-story";
import {
  NEEDLE_LENGTH,
  VIEW,
  at,
  channelShape,
  channels,
  deepLayer,
  fibres,
  needleOffsets,
  newFibres,
  onSurface,
  outerLayer,
  penStart,
  pressAcross,
} from "../skin";
import styles from "./story.module.css";

function animate(tl: gsap.core.Timeline) {
  // The numbing cream is wiped off.
  tl.to("[data-cream]", { attr: { "stroke-dashoffset": -1 }, duration: 0.2 }, 0.12);

  // The pen presses its way across, leaving channels behind.
  pressAcross(tl, (stamp, time) => {
    tl.set(`[data-channel="${stamp}"]`, { opacity: 1 }, time);
  });
  tl.to("[data-flush]", { opacity: 0.34, duration: 0.9 }, 0.5);

  // The serum goes on, and down into the channels.
  tl.to("[data-serum]", { opacity: 1, duration: 0.02 }, 1.55);
  tl.to("[data-serum]", { attr: { "stroke-dashoffset": 0 }, duration: 0.2 }, 1.55);
  channels.forEach(({ x, y }, i) => {
    tl.to(
      `[data-fill="${i}"]`,
      { attr: { transform: `${at(x, y)} scale(1 1)` }, duration: 0.12 },
      1.58 + (x / VIEW.width) * 0.2,
    );
  });

  // It sinks in, the channels close, and new collagen forms below.
  tl.to("[data-serum]", { opacity: 0, duration: 0.2 }, 2.15);
  channels.forEach(({ x, y }, i) => {
    tl.to(
      `[data-opening="${i}"], [data-fill="${i}"]`,
      { attr: { transform: `${at(x, y)} scale(0 1)` }, duration: 0.25 },
      2.2,
    );
  });
  tl.to("[data-flush]", { opacity: 0.16, duration: 0.45 }, 2.4);
  tl.to(
    "[data-new-fibre]",
    { opacity: 1, attr: { "stroke-dashoffset": 0 }, duration: 0.25, stagger: 0.01 },
    2.4,
  );
}

export function MicroneedlingStory({
  steps,
}: {
  /** Four: numbing, the needles, the serum, and the skin repairing. */
  steps: TreatmentStep[];
}) {
  return (
    <TreatmentStory steps={steps} view={VIEW} animate={animate}>
      <path className={styles.deep} d={deepLayer} />
      <path className={styles.outer} d={outerLayer} />
      <path data-flush className={styles.flush} d={outerLayer} />
      {fibres.map((d) => (
        <path key={d} className={styles.fibre} d={d} />
      ))}
      {newFibres.map((d) => (
        <path
          key={d}
          data-new-fibre
          className={styles.newFibre}
          d={d}
          pathLength={1}
          strokeDasharray="1 1"
          strokeDashoffset={1}
        />
      ))}

      {channels.map(({ x, y, stamp }, i) => (
        <g key={x} data-channel={stamp} className={styles.channel}>
          <path
            data-opening={i}
            className={styles.opening}
            d={channelShape}
            transform={`${at(x, y)} scale(1 1)`}
          />
          <path
            data-fill={i}
            className={styles.fill}
            d={channelShape}
            transform={`${at(x, y)} scale(1 0)`}
          />
        </g>
      ))}

      <path
        data-serum
        className={styles.serum}
        d={onSurface(7)}
        pathLength={1}
        strokeDasharray="1 1"
        strokeDashoffset={1}
      />
      <path
        data-cream
        className={styles.cream}
        d={onSurface(17)}
        pathLength={1}
        strokeDasharray="1 1"
        strokeDashoffset={0}
      />

      <g data-pen transform={penStart}>
        {needleOffsets.map((x) => (
          <path
            key={x}
            className={styles.needle}
            d={`M${x - 3} -14 L${x + 3} -14 L${x} ${NEEDLE_LENGTH - 10}Z`}
          />
        ))}
        <path className={styles.tip} d="M-68 -12 H68 L60 -96 H-60Z" />
        <path className={styles.body} d="M-60 -104 H60 L76 -170 V-640 H-76 V-170Z" />
      </g>

      <text className={styles.note} x="970" y="682">
        Not to scale
      </text>
    </TreatmentStory>
  );
}
