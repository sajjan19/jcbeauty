"use client";

import { useTransition } from "react";
import { withdrawChange } from "./my-actions";
import styles from "./page.module.css";

/** Takes back a request Japman hasn't answered yet. */
export function WithdrawButton({ reference }: { reference: string }) {
  const [busy, start] = useTransition();
  return (
    <button
      type="button"
      className={styles.textButton}
      disabled={busy}
      onClick={() => start(() => withdrawChange(reference))}
    >
      {busy ? "Taking it back…" : "Take it back"}
    </button>
  );
}
