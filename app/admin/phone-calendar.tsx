"use client";

import { useState, useTransition } from "react";
import { newCalendarLink } from "./actions";
import styles from "./page.module.css";

/**
 * Sets up her appointments in the Calendar app on her iPhone or Mac: one
 * tap subscribes, and from then on her phone keeps itself up to date.
 */
export function PhoneCalendar({ feedUrl }: { feedUrl: string }) {
  const [copied, setCopied] = useState(false);
  const [busy, startBusy] = useTransition();
  // webcal:// is what makes an iPhone offer "Subscribe" rather than download.
  const webcal = feedUrl.replace(/^https?:\/\//, "webcal://");

  async function copy() {
    try {
      await navigator.clipboard.writeText(feedUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this link:", feedUrl);
    }
  }

  function replaceLink() {
    const sure = window.confirm(
      "Make a new link? The old one stops working, so any phone or computer " +
        "using it will need to subscribe again with the new one.",
    );
    if (sure) startBusy(() => newCalendarLink());
  }

  return (
    <section className={styles.section}>
      <h2 className={styles.sectionTitle}>Your calendar on your phone</h2>
      <p className={styles.phoneCalIntro}>
        See every appointment and your time off in the Calendar app on your
        iPhone, iPad or Mac. Open this page on that device and tap the button,
        then tap Subscribe. Changes you make here show up there on their own,
        usually within 15 minutes.
      </p>
      <div className={styles.phoneCalActions}>
        <a href={webcal} className="btn btn-sm">
          Add to Apple Calendar
        </a>
        <button type="button" className="btn btn-outline btn-sm" onClick={copy}>
          {copied ? "Copied" : "Copy Link"}
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={replaceLink}
          disabled={busy}
        >
          {busy ? "Making…" : "Make a New Link"}
        </button>
      </div>
      <p className={styles.phoneCalNote}>
        Keep this link to yourself: anyone who has it can see your clients&apos;
        names and numbers. If it gets out, make a new one. It works one way, so
        move or cancel appointments here rather than in the Calendar app.
      </p>
    </section>
  );
}
