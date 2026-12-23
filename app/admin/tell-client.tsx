"use client";

import { useEffect, useRef } from "react";
import type { ChangeMessage } from "@/lib/change-message";
import styles from "./tell-client.module.css";

/**
 * Shown once a change is saved. The buttons open her own Messages or Mail
 * with the words filled in; nothing goes out until she presses send there.
 */
export function TellClient({
  message,
  onClose,
}: {
  message: ChangeMessage;
  /** Adds a way to put it away, where it isn't inside a pop-up. */
  onClose?: () => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const { firstName, phone, email, subject, body } = message;
  const words = encodeURIComponent(body);

  // In a tall pop-up it can land below the fold.
  useEffect(() => {
    root.current?.scrollIntoView({ block: "nearest" });
  }, [body]);

  return (
    <div ref={root} className={styles.tell} role="status">
      <p className={styles.title}>Saved. {firstName} hasn&apos;t been told yet.</p>
      <p className={styles.words}>{body}</p>
      <div className={styles.actions}>
        {/* "?&body=" is the form both iPhone and Android understand. */}
        {phone && (
          <a className="btn btn-sm" href={`sms:${phone}?&body=${words}`}>
            Text {firstName}
          </a>
        )}
        {email && (
          <a
            className={`btn btn-sm ${phone ? "btn-outline" : ""}`}
            href={`mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${words}`}
          >
            Email {firstName}
          </a>
        )}
        {onClose && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
            Not now
          </button>
        )}
      </div>
    </div>
  );
}
