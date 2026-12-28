"use client";

import { useRef, useState, useTransition } from "react";
import { FILLS, fillIn, type MessageInfo, type Wording } from "@/lib/message-wording";
import { saveMessageWording } from "./site-actions";
import styles from "./site.module.css";

/** One message: opens to change its words, with a preview underneath. */
export function WordingForm({ message, current }: { message: MessageInfo; current: Wording }) {
  const [words, setWords] = useState(current);
  const [status, setStatus] = useState<{ error?: string; saved?: boolean }>({});
  const [saving, start] = useTransition();
  const body = useRef<HTMLTextAreaElement>(null);
  /** She has put the cursor somewhere; until then details go on the end. */
  const placed = useRef(false);
  const { original, fills = FILLS } = message;
  const isOriginal = words.subject === original.subject && words.body === original.body;

  function change(next: Partial<Wording>) {
    setWords({ ...words, ...next });
    setStatus({});
  }

  /** Puts {date} and the like where the cursor is in the message. */
  function insert(key: string) {
    const box = body.current!;
    const end = words.body.length;
    const from = placed.current ? box.selectionStart : end;
    const to = placed.current ? box.selectionEnd : end;
    const added = `{${key}}`;
    change({ body: words.body.slice(0, from) + added + words.body.slice(to) });
    requestAnimationFrame(() => {
      box.focus();
      box.setSelectionRange(from + added.length, from + added.length);
    });
  }

  function save(next: Wording | null) {
    start(async () => {
      const error = await saveMessageWording(message.kind, next);
      if (!error && !next) setWords(original);
      setStatus(error ? { error } : { saved: true });
    });
  }

  return (
    <details className={styles.wording}>
      <summary className={styles.row}>
        <span className={styles.rowMain}>
          <span className={styles.rowTitle}>{message.label}</span>
          <span className={styles.rowSub}>{message.when}</span>
        </span>
        <svg
          viewBox="0 0 24 24"
          width="18"
          height="18"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </summary>
      <form
        className={`${styles.form} ${styles.wordingForm}`}
        onSubmit={(e) => {
          e.preventDefault();
          save(words);
        }}
      >
        {!message.textOnly && (
          <label className="field">
            <span className="label">Email subject</span>
            <input
              className="input"
              value={words.subject}
              maxLength={150}
              onChange={(e) => change({ subject: e.target.value })}
            />
          </label>
        )}
        <div>
          <label className="field">
            <span className="label">Message</span>
            <textarea
              ref={body}
              onFocus={() => {
                placed.current = true;
              }}
              className="textarea"
              value={words.body}
              maxLength={1000}
              onChange={(e) => change({ body: e.target.value })}
            />
          </label>
          <div className={styles.fills} role="group" aria-label="Add a detail to the message">
            <span className={styles.note}>Add:</span>
            {Object.keys(fills).map((key) => (
              <button key={key} type="button" className={styles.fill} onClick={() => insert(key)}>
                {key}
              </button>
            ))}
          </div>
        </div>

        <div className={styles.preview}>
          <span className={styles.note}>How it reads</span>
          {!message.textOnly && <strong>{fillIn(words.subject, fills)}</strong>}
          <p>
            {!message.byHand && `Hi ${fills.name},\n\n`}
            {fillIn(words.body, fills)}
          </p>
          {message.adds && <span className={styles.note}>Then, added for you: {message.adds}.</span>}
        </div>

        {status.error && (
          <div className="notice notice-error" role="alert">
            {status.error}
          </div>
        )}
        {status.saved && (
          <div className="notice notice-success" role="status">
            Saved.
          </div>
        )}
        <div className={styles.actions}>
          <button type="submit" className="btn" disabled={saving}>
            {saving ? "Saving…" : "Save"}
          </button>
          {!isOriginal && (
            <button type="button" className="btn btn-ghost" disabled={saving} onClick={() => save(null)}>
              Use the original words
            </button>
          )}
        </div>
      </form>
    </details>
  );
}
