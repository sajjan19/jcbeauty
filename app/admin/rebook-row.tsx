"use client";

import { useState } from "react";
import { markRebookTexted } from "./site-actions";
import styles from "./insights.module.css";

/**
 * Someone worth texting to book again. Text opens her own Messages with the words
 * filled in and marks them as texted. There's no way to know whether she
 * went on to press send, so the mark can be undone.
 */
export function RebookRow({
  id,
  name,
  about,
  href,
  textedOn,
  today,
}: {
  /** Their last visit. */
  id: number;
  name: string;
  /** "Brow Sculpt · 6 weeks ago · 7 visits". */
  about: string;
  /** Null when there's no phone number. */
  href: string | null;
  /** "Dec 28", or null when they haven't been texted. */
  textedOn: string | null;
  today: string;
}) {
  const [texted, setTexted] = useState(textedOn);
  const [problem, setProblem] = useState<string | null>(null);

  async function mark(next: string | null) {
    const before = texted;
    setTexted(next);
    setProblem(null);
    // Opening Messages can cut the first try off, so it gets a second.
    const save = () => markRebookTexted(id, next !== null);
    const wrong = await save()
      .catch(save)
      .catch(() => "That couldn't be saved. Check your connection and try again.");
    if (wrong) {
      setTexted(before);
      setProblem(wrong);
    }
  }

  return (
    <li className={styles.followRow}>
      <span className={styles.followMain}>
        <span className={styles.rankName}>{name}</span>
        <span className={styles.rankSub}>{about}</span>
        <span role="status">
          {texted && (
            <span className={styles.texted}>
              Texted {texted}
              <button
                type="button"
                className={styles.undo}
                onClick={() => mark(null)}
                aria-label={`Undo: ${name} hasn't been texted`}
              >
                Undo
              </button>
            </span>
          )}
          {problem && <span className={styles.textProblem}>{problem}</span>}
        </span>
      </span>
      {href && (
        <a
          className={styles.textLink}
          href={href}
          onClick={() => mark(today)}
          aria-label={texted ? `Text ${name} again` : `Text ${name}`}
        >
          {texted ? "Text again" : "Text"}
        </a>
      )}
    </li>
  );
}
