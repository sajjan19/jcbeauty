"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CategoryIcon } from "@/components/motifs";
import type { Service, ServiceCategory } from "@/lib/content";
import { lockScroll } from "@/lib/scroll-lock";
import { formatDuration } from "@/lib/time";
import styles from "./service-quiz.module.css";

type Facts = { suits: string; get: string; lasts: [string, string] };

/** Why each service fits, from the service descriptions and the FAQ. */
const facts: Record<string, Facts> = {
  "microneedling-pdrn": {
    suits: "You want smoother, more even skin and you're fine with needles. Numbing cream goes on first.",
    get: "Fine needles, then a PDRN serum. Works deeper than nano infusion.",
    lasts: ["Afterwards", "Redness for a day or two"],
  },
  "microneedling-exosomes": {
    suits: "You want a brighter, fresher look and you're fine with needles. Numbing cream goes on first.",
    get: "Fine needles, then an exosome serum. Works deeper than nano infusion.",
    lasts: ["Afterwards", "Redness for a day or two"],
  },
  "nano-infusion-pdrn": {
    suits: "You want smoother, more even skin without needles. Good for sensitive skin or a first treatment.",
    get: "A PDRN serum pressed gently into the surface of your skin.",
    lasts: ["Afterwards", "Little to no downtime"],
  },
  "nano-infusion-exosomes": {
    suits: "You want a brighter, fresher look without needles. Good for sensitive skin or a first treatment.",
    get: "An exosome serum pressed gently into the surface of your skin.",
    lasts: ["Afterwards", "Little to no downtime"],
  },
  "brow-sculpt": {
    suits: "You like your brows and just want them neat.",
    get: "Brows mapped to your face, then threaded. No wax.",
    lasts: ["How often", "A regular tidy-up"],
  },
  "brow-sculpt-tint": {
    suits: "You want more definition, but not a lifted look.",
    get: "The sculpt, plus a tint matched to your hair and skin tone.",
    lasts: ["Lasts", "Tint, 2 to 4 weeks"],
  },
  "brow-lamination": {
    suits: "You want fuller brows. It works well on sparse or unruly ones.",
    get: "Hairs lifted and set in place, with strays threaded.",
    lasts: ["Lasts", "6 to 8 weeks"],
  },
  "brow-lamination-tint": {
    suits: "You want the most definition of any brow option.",
    get: "The lamination, plus a tint.",
    lasts: ["Lasts", "6 to 8 weeks"],
  },
  "korean-lash-lift": {
    suits: "You want your eyes to look more open, and you like your lash colour.",
    get: "Your own lashes curled up and set. No extensions.",
    lasts: ["Lasts", "6 to 8 weeks"],
  },
  "korean-lash-lift-tint": {
    suits: "You want to skip mascara, or your lashes are light at the tips.",
    get: "The lash lift, plus a tint.",
    lasts: ["Lasts", "6 to 8 weeks"],
  },
};

type Answer = { label: string; note?: string; keeps: string[] };
type Question = { ask: string; answers: Answer[] };

/** After "skin, brows or lashes": each answer keeps the services that fit. */
const questions: Record<ServiceCategory, Question[]> = {
  brows: [
    {
      ask: "What look do you want?",
      answers: [
        {
          label: "A clean, tidy shape",
          keeps: ["brow-sculpt", "brow-sculpt-tint"],
        },
        {
          label: "Fuller and lifted",
          note: "Brushed up and set in place",
          keeps: ["brow-lamination", "brow-lamination-tint"],
        },
      ],
    },
    {
      ask: "Would you like them darker too?",
      answers: [
        {
          label: "No, keep my colour",
          keeps: ["brow-sculpt", "brow-lamination"],
        },
        {
          label: "Yes, add a tint",
          note: "Matched to your hair and skin tone",
          keeps: ["brow-sculpt-tint", "brow-lamination-tint"],
        },
      ],
    },
  ],
  lashes: [
    {
      ask: "Would you like them darker too?",
      answers: [
        { label: "No, just the curl", keeps: ["korean-lash-lift"] },
        {
          label: "Yes, so I can skip mascara",
          keeps: ["korean-lash-lift-tint"],
        },
      ],
    },
  ],
  skin: [
    {
      ask: "Are you okay with needles?",
      answers: [
        {
          label: "Yes",
          note: "Works deeper, with redness for a day or two",
          keeps: ["microneedling-pdrn", "microneedling-exosomes"],
        },
        {
          label: "No needles, please",
          note: "Gentler, with little to no downtime",
          keeps: ["nano-infusion-pdrn", "nano-infusion-exosomes"],
        },
      ],
    },
    {
      ask: "What matters most to you?",
      answers: [
        {
          label: "Smoother, more even skin",
          keeps: ["microneedling-pdrn", "nano-infusion-pdrn"],
        },
        {
          label: "A brighter, fresher look",
          keeps: ["microneedling-exosomes", "nano-infusion-exosomes"],
        },
      ],
    },
  ],
};

/** What rules a treatment out. The full list is on the Info page. */
const notFor: Record<ServiceCategory, string> = {
  skin: "Not available if you're pregnant or breastfeeding, or have taken Accutane in the last 6 months.",
  brows:
    "Not available if you're pregnant or breastfeeding, or have taken Accutane in the last 6 months.",
  lashes:
    "Not available if you're pregnant or breastfeeding, or have had a lash lift or perm in the last 6 weeks.",
};

/**
 * Where the answers so far have got to. A question that can't narrow things
 * down is skipped, which happens when she has hidden a service.
 */
function follow(all: Service[], asked: Question[], given: string[]) {
  let left = all;
  const steps: { ask: string; answers: Answer[] }[] = [];
  for (const { ask, answers } of asked) {
    const fits = (a: Answer) => left.filter((s) => a.keeps.includes(s.slug));
    const useful = answers.filter((a) => fits(a).length > 0);
    if (useful.length < 2) continue;
    steps.push({ ask, answers: useful });
    const answer = useful.find((a) => a.label === given[steps.length - 1]);
    if (!answer) return { left, next: steps[steps.length - 1] };
    left = fits(answer);
  }
  return { left, next: undefined };
}

/** The button, and the pop-up of questions it opens. */
export function ServiceQuiz({
  categories,
  services,
}: {
  categories: { id: ServiceCategory; label: string }[];
  services: Service[];
}) {
  // A service added in the admin has no facts above, so it's left out here.
  const known = services.filter((s) => facts[s.slug]);
  const groups = categories.filter((c) =>
    known.some((s) => s.category === c.id),
  );

  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<ServiceCategory>();
  const [given, setGiven] = useState<string[]>([]);
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  const inCategory = known.filter((s) => s.category === category);
  const { left, next } = category
    ? follow(inCategory, questions[category], given)
    : { left: known, next: undefined };
  const result = category && !next ? left[0] : undefined;
  const step = category ? given.length + 1 : 0;

  useEffect(() => {
    if (!open) return;
    dialog.current?.showModal();
    return lockScroll();
  }, [open]);

  // Each new question is read out, and the keyboard carries on from it.
  useEffect(() => {
    if (open) heading.current?.focus({ preventScroll: true });
  }, [open, step]);

  const restart = () => {
    setCategory(undefined);
    setGiven([]);
  };
  const back = () =>
    given.length > 0 ? setGiven(given.slice(0, -1)) : setCategory(undefined);
  const close = () => dialog.current?.close();

  if (groups.length === 0) return null;

  return (
    <>
      <button
        type="button"
        className="btn btn-outline"
        aria-haspopup="dialog"
        onClick={() => {
          restart();
          setOpen(true);
        }}
      >
        <span className="label-long">Which service is right for you?</span>
        <span className="label-short">Help me choose</span>
      </button>

      <dialog
        ref={dialog}
        className={styles.dialog}
        aria-labelledby="quiz-title"
        // Escape, the close button and a tap outside all end up here.
        onClose={() => setOpen(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
      >
        <div className={styles.inside}>
          <div className={styles.bar}>
            {category ? (
              <button type="button" className={styles.plain} onClick={back}>
                Back
              </button>
            ) : (
              <span />
            )}
            <button
              type="button"
              className={styles.close}
              aria-label="Close"
              onClick={close}
            >
              <svg
                viewBox="0 0 24 24"
                width="22"
                height="22"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>

          {/* A new key per step, so each one slides in. */}
          <div key={step} className={styles.step}>
            {result && category ? (
              <>
                <p className={styles.lead}>Right for you</p>
                <div className={styles.resultHead}>
                  <h2 id="quiz-title" ref={heading} tabIndex={-1}>
                    {result.name}
                  </h2>
                  <p>
                    <strong>${result.price}</strong>
                    {formatDuration(result.durationMinutes)}
                  </p>
                </div>
                <dl className={styles.facts}>
                  <div>
                    <dt>Why it fits</dt>
                    <dd>{facts[result.slug].suits}</dd>
                  </div>
                  <div>
                    <dt>What you get</dt>
                    <dd>{facts[result.slug].get}</dd>
                  </div>
                  <div>
                    <dt>{facts[result.slug].lasts[0]}</dt>
                    <dd>{facts[result.slug].lasts[1]}</dd>
                  </div>
                </dl>
                <p className={styles.notFor}>{notFor[category]}</p>
                <div className={styles.end}>
                  <Link href={`/book?service=${result.slug}`} className="btn">
                    Book this
                  </Link>
                  <button
                    type="button"
                    className={styles.plain}
                    onClick={restart}
                  >
                    Start again
                  </button>
                </div>
              </>
            ) : (
              <>
                <h2 id="quiz-title" ref={heading} tabIndex={-1}>
                  {next ? next.ask : "What would you like done?"}
                </h2>
                <ul className={styles.answers}>
                  {next
                    ? next.answers.map(({ label, note }) => (
                        <li key={label}>
                          <button
                            type="button"
                            onClick={() => setGiven([...given, label])}
                          >
                            <span>
                              {label}
                              {note && <small>{note}</small>}
                            </span>
                          </button>
                        </li>
                      ))
                    : groups.map(({ id, label }) => (
                        <li key={id}>
                          <button type="button" onClick={() => setCategory(id)}>
                            <CategoryIcon category={id} size={30} />
                            <span>{label}</span>
                          </button>
                        </li>
                      ))}
                </ul>
              </>
            )}
          </div>

          {/* The suggestion taking shape: what's ruled out fades. */}
          {next && (
            <div className={styles.fits}>
              <p id="quiz-fits">Could suit you</p>
              <ul aria-labelledby="quiz-fits">
                {inCategory.map((s) => {
                  const out = !left.includes(s);
                  return (
                    <li key={s.slug} data-out={out || undefined}>
                      {out ? <s>{s.name}</s> : s.name}
                      <span>${s.price}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      </dialog>
    </>
  );
}
