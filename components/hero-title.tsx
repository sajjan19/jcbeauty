"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { BrowStroke } from "./motifs";
import styles from "./hero-title.module.css";

/**
 * The home headline. Its words rise into place one after another, then the
 * brow is drawn under "you".
 *
 * All CSS, so it starts with the first paint instead of waiting for
 * scripts. This only remembers that it has played: coming back to the home
 * page from another one shows it finished.
 */
let played = false;

/** One word, rising from behind its own baseline. */
function Word({ children, order }: { children: string; order: number }) {
  return (
    <span className={styles.word}>
      <span className={styles.rise} style={{ "--order": order } as CSSProperties}>
        {children}
      </span>
    </span>
  );
}

export function HeroTitle({ className }: { className: string }) {
  const [still] = useState(() => played);
  useEffect(() => {
    played = true;
  }, []);

  return (
    <h1 className={`${className} ${still ? styles.still : ""}`}>
      <Word order={0}>Beauty</Word> <Word order={1}>that</Word>{" "}
      <Word order={2}>suits</Word>{" "}
      <em className={styles.you}>
        <Word order={3}>you</Word>
        <BrowStroke />
      </em>
      <Word order={3}>.</Word>
    </h1>
  );
}
