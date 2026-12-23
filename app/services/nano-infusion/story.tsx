"use client";

import type gsap from "gsap";
import type { TreatmentStep } from "@/lib/content";
import { generator, round } from "../drawing";
import {
  VIEW,
  deepLayer,
  fibres,
  onSurface,
  outerLayer,
  penStart,
  pressAcross,
  stamps,
  surfaceAt,
} from "../skin";
import { TreatmentStory } from "../treatment-story";
import skin from "../microneedling/story.module.css";
import styles from "./story.module.css";

/** Drops of serum, each pressed a little way into the outer layer. */
const drops = (() => {
  const random = generator(17);
  return stamps.flatMap(({ x }, stamp) =>
    Array.from({ length: 13 }, (_, i) => {
      const cx = round(x - 78 + (i / 12) * 156 + (random() - 0.5) * 8);
      const top = surfaceAt(cx);
      return { stamp, cx, top, cy: round(top + 14 + random() * 52), r: round(3.5 + random() * 2.5) };
    }),
  );
})();

/** The tip's points: far too small to reach through the skin. */
const points = Array.from({ length: 13 }, (_, i) => {
  const x = -72 + i * 12;
  return `M${x - 4} -10 L${x + 4} -10 L${x} 3Z`;
}).join(" ");

function animate(tl: gsap.core.Timeline) {
  // Each press moves serum from the surface into the skin.
  pressAcross(tl, (stamp, time) => {
    drops.forEach((drop, i) => {
      if (drop.stamp !== stamp) return;
      tl.set(`[data-drop="${i}"]`, { opacity: 1 }, time);
      tl.to(`[data-drop="${i}"]`, { attr: { cy: drop.cy }, duration: 0.14 }, time);
    });
  });
  tl.to("[data-serum]", { opacity: 0.35, duration: 0.6 }, 0.42);
  tl.to("[data-serum]", { opacity: 0, duration: 0.4 }, 1.3);

  // It's taken up, and light catches the surface.
  tl.to("[data-drop]", { opacity: 0.25, duration: 0.4 }, 2.2);
  tl.to("[data-glow]", { opacity: 1, attr: { "stroke-dashoffset": 0 }, duration: 0.5 }, 2.25);
}

export function NanoInfusionStory({
  steps,
}: {
  /** Four: the serum, pressed in, near the surface, and afterwards. */
  steps: TreatmentStep[];
}) {
  return (
    <TreatmentStory steps={steps} view={VIEW} animate={animate}>
      <path className={skin.deep} d={deepLayer} />
      <path className={skin.outer} d={outerLayer} />
      {fibres.map((d) => (
        <path key={d} className={skin.fibre} d={d} />
      ))}
      <path
        data-glow
        className={styles.glow}
        d={onSurface(-5)}
        pathLength={1}
        strokeDasharray="1 1"
        strokeDashoffset={1}
      />
      {drops.map((d, i) => (
        <circle key={i} data-drop={i} className={styles.drop} cx={d.cx} cy={d.top} r={d.r} />
      ))}
      <path data-serum className={styles.serum} d={onSurface(7)} />

      <g data-pen transform={penStart}>
        <path className={styles.points} d={points} />
        <path className={skin.tip} d="M-84 -10 H84 V-40 L60 -96 H-60 L-84 -40Z" />
        <path className={skin.body} d="M-60 -104 H60 L76 -170 V-640 H-76 V-170Z" />
      </g>

      <text className={skin.note} x="970" y="682">
        Not to scale
      </text>
    </TreatmentStory>
  );
}
