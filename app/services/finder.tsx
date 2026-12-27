"use client";

import Link from "next/link";
import { useState } from "react";
import { CategoryIcon } from "@/components/motifs";
import type { Service, ServiceCategory } from "@/lib/content";
import { formatDuration } from "@/lib/time";
import styles from "./finder.module.css";

type Match = { want: string; get: string; lasts: [string, string]; suits: string };

/** What each service is for, from the service descriptions and the FAQ. */
const match: Record<string, Match> = {
  "microneedling-pdrn": {
    want: "Smoother, more even skin",
    get: "Fine needles, then a PDRN serum. Works deeper than nano infusion.",
    lasts: ["Afterwards", "Redness for a day or two"],
    suits: "You're fine with needles. Numbing cream goes on first.",
  },
  "microneedling-exosomes": {
    want: "Brighter, fresher skin",
    get: "Fine needles, then an exosome serum. Works deeper than nano infusion.",
    lasts: ["Afterwards", "Redness for a day or two"],
    suits: "You're fine with needles. Numbing cream goes on first.",
  },
  "nano-infusion-pdrn": {
    want: "Smoother skin, without needles",
    get: "A PDRN serum pressed gently into the surface of your skin.",
    lasts: ["Afterwards", "Little to no downtime"],
    suits: "You have sensitive skin, or it's your first skin treatment.",
  },
  "nano-infusion-exosomes": {
    want: "Brighter skin, without needles",
    get: "An exosome serum pressed gently into the surface of your skin.",
    lasts: ["Afterwards", "Little to no downtime"],
    suits: "You have sensitive skin, or it's your first skin treatment.",
  },
  "brow-sculpt": {
    want: "A clean, tidy shape",
    get: "Brows mapped to your face, then threaded. No wax.",
    lasts: ["How often", "A regular tidy-up"],
    suits: "You like your brows and just want them neat.",
  },
  "brow-sculpt-tint": {
    want: "A clean shape with more colour",
    get: "The sculpt, plus a tint matched to your hair and skin tone.",
    lasts: ["Lasts", "Tint, 2 to 4 weeks"],
    suits: "You want more definition, but not a lifted look.",
  },
  "brow-lamination": {
    want: "Fuller, lifted brows",
    get: "Hairs lifted and set in place, with strays threaded.",
    lasts: ["Lasts", "6 to 8 weeks"],
    suits: "Your brows are sparse or hard to keep in place.",
  },
  "brow-lamination-tint": {
    want: "Fuller, lifted and darker brows",
    get: "The lamination, plus a tint.",
    lasts: ["Lasts", "6 to 8 weeks"],
    suits: "You want the most definition of any brow option.",
  },
  "korean-lash-lift": {
    want: "Curled lashes, so my eyes look more open",
    get: "Your own lashes curled up and set. No extensions.",
    lasts: ["Lasts", "6 to 8 weeks"],
    suits: "You're happy with your lash colour.",
  },
  "korean-lash-lift-tint": {
    want: "Curled and darker, so I can skip mascara",
    get: "The lash lift, plus a tint.",
    lasts: ["Lasts", "6 to 8 weeks"],
    suits: "Your lashes are light at the tips.",
  },
};

/** What rules a treatment out. The full list is on the Info page. */
const notFor: Record<ServiceCategory, string> = {
  skin: "Not available if you're pregnant or breastfeeding, or have taken Accutane in the last 6 months.",
  brows:
    "Not available if you're pregnant or breastfeeding, or have taken Accutane in the last 6 months.",
  lashes:
    "Not available if you're pregnant or breastfeeding, or have had a lash lift or perm in the last 6 weeks.",
};

/** Pick what you want, get the one service that does it. */
export function ServiceFinder({
  categories,
  services,
}: {
  categories: { id: ServiceCategory; label: string }[];
  services: Service[];
}) {
  // A service added in the admin has no entry above, so it's left out here.
  const groups = categories
    .map(({ id, label }) => ({
      id,
      label,
      choices: services.filter((s) => s.category === id && match[s.slug]),
    }))
    .filter((g) => g.choices.length > 0);

  const [category, setCategory] = useState<ServiceCategory>("brows");
  // Each kind remembers its own answer while they look at another.
  const [picked, setPicked] = useState<
    Partial<Record<ServiceCategory, string>>
  >({});

  const group = groups.find((g) => g.id === category) ?? groups[0];
  if (!group) return null;
  const chosen =
    group.choices.find((s) => s.slug === picked[group.id]) ?? group.choices[0];
  const facts = match[chosen.slug];

  return (
    <section className={styles.section} aria-labelledby="finder">
      <h2 id="finder">Which service is right for you?</h2>

      <div className={styles.tabs} role="group" aria-label="Kind of treatment">
        {groups.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            aria-pressed={id === group.id}
            onClick={() => setCategory(id)}
          >
            <CategoryIcon category={id} size={22} />
            {label}
          </button>
        ))}
      </div>

      <div className={styles.finder}>
        <fieldset className={styles.wants}>
          <legend>I want&hellip;</legend>
          {group.choices.map((s) => (
            <label key={s.slug}>
              <input
                type="radio"
                name="want"
                checked={s.slug === chosen.slug}
                onChange={() =>
                  setPicked((now) => ({ ...now, [group.id]: s.slug }))
                }
              />
              {match[s.slug].want}
            </label>
          ))}
        </fieldset>

        <div className={styles.answer} aria-live="polite">
          <div className={styles.answerHead}>
            <h3>{chosen.name}</h3>
            <p>
              <strong>${chosen.price}</strong>
              {formatDuration(chosen.durationMinutes)}
            </p>
          </div>
          <dl className={styles.facts}>
            <div>
              <dt>Right for you if</dt>
              <dd>{facts.suits}</dd>
            </div>
            <div>
              <dt>What you get</dt>
              <dd>{facts.get}</dd>
            </div>
            <div>
              <dt>{facts.lasts[0]}</dt>
              <dd>{facts.lasts[1]}</dd>
            </div>
          </dl>
          <Link href={`/book?service=${chosen.slug}`} className="btn">
            Book {chosen.name}
          </Link>
        </div>
      </div>

      <p className={styles.notFor}>
        {notFor[group.id]} <Link href="/info">How to get ready</Link>
      </p>
    </section>
  );
}
