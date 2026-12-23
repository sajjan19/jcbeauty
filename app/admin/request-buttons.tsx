"use client";

import { useState, useTransition } from "react";
import { answerChange } from "./request-actions";
import styles from "./site.module.css";

/** Yes and no on a client's request. Either one tells the client. */
export function RequestButtons({ id, kind }: { id: number; kind: "move" | "cancel" }) {
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const answer = (yes: boolean) =>
    start(async () => {
      setError(await answerChange(id, yes));
    });

  return (
    <div className={styles.requestAnswer}>
      <div className={styles.actions}>
        <button
          type="button"
          className={`btn btn-sm ${kind === "move" ? "btn-success" : "btn-danger"}`}
          disabled={busy}
          onClick={() => answer(true)}
        >
          {kind === "move" ? "Move it" : "Cancel it"}
        </button>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          disabled={busy}
          onClick={() => answer(false)}
        >
          Keep as it is
        </button>
      </div>
      {error && (
        <p className="error-text" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
