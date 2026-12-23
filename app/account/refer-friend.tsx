"use client";

import { useState } from "react";
import styles from "./page.module.css";

/** Their link to send. Opens the phone's share sheet, or copies it. */
export function ReferFriend({
  link,
  amount,
  waiting,
  heading = true,
}: {
  link: string;
  amount: number;
  /** Thank-yous earned and not used yet. */
  waiting: number;
  /** Off on its own page, which has the title already. */
  heading?: boolean;
}) {
  const [copied, setCopied] = useState<"yes" | "no" | null>(null);

  async function share() {
    const text = `Here's $${amount} off your first visit with JC Beauty:`;
    if (navigator.share) {
      try {
        await navigator.share({ text, url: link });
        return;
      } catch (err) {
        // Closed without sending: nothing more to do.
        if (err instanceof DOMException && err.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(link);
      setCopied("yes");
    } catch {
      setCopied("no");
    }
  }

  return (
    <div className={styles.block}>
      {heading && <h2 className={styles.sectionTitle}>Refer a friend</h2>}
      <div className={styles.referCard}>
        <p className={styles.referText}>
          Send a friend your link. They get ${amount} off their first visit, and
          once they&apos;ve been, you get ${amount} off your next one.
        </p>
        {waiting > 0 && (
          <p className={styles.referWaiting}>
            {waiting === 1 ? "A friend has" : `${waiting} friends have`} been in.
            Your thank-you comes off when you next book.
          </p>
        )}
        <button type="button" className="btn btn-sm" onClick={share}>
          Send my link
        </button>
        <p className={styles.referLink} role="status">
          {copied === "yes" && "Link copied. Paste it in a message."}
          {copied === "no" && `Copy this link: ${link}`}
        </p>
      </div>
    </div>
  );
}
