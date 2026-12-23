"use client";

import { useState, useTransition } from "react";
import { saveReferral } from "./promo-actions";
import styles from "./offers.module.css";

/** Turns "refer a friend" on (with an amount), changes it, or turns it off. */
export function ReferralForm({ amount }: { amount: number }) {
  const [value, setValue] = useState(amount ? String(amount) : "");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [saving, start] = useTransition();

  function save(next: number) {
    setMessage(null);
    start(async () => {
      const error = await saveReferral(next);
      if (!error && next === 0) setValue("");
      setMessage(
        error
          ? { ok: false, text: error }
          : {
              ok: true,
              text: next
                ? `On. Clients can now send friends $${next} off.`
                : "Off. Thank-yous already earned still count.",
            },
      );
    });
  }

  return (
    <form
      className={styles.referral}
      onSubmit={(e) => {
        e.preventDefault();
        const next = value.trim() === "" ? NaN : Number(value);
        if (next === 0) return setMessage({ ok: false, text: "Enter at least $1, or turn it off." });
        save(next);
      }}
    >
      <label className="field">
        <span className="label">Dollars off for each of them</span>
        <input
          className="input"
          inputMode="numeric"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="10"
        />
      </label>
      <div className={styles.referralButtons}>
        <button type="submit" className="btn btn-sm" disabled={saving}>
          {amount ? "Save" : "Turn on"}
        </button>
        {amount > 0 && (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={saving}
            onClick={() => save(0)}
          >
            Turn off
          </button>
        )}
      </div>
      {message && (
        <p className={message.ok ? "hint" : "error-text"} role={message.ok ? "status" : "alert"}>
          {message.text}
        </p>
      )}
    </form>
  );
}
