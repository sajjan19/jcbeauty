"use client";

import { useActionState, useState } from "react";
import type { ClientLoyalty } from "@/lib/loyalty";
import { saveClientLoyalty, type SaveLoyaltyState } from "./actions";
import styles from "./loyalty-form.module.css";

const MOST = 9;

/**
 * A client's loyalty card, for Japman to see and correct: a visit from before
 * the site, a reward as a thank-you, one she already gave in person.
 */
export function LoyaltyForm({
  clientId,
  firstName,
  hasEmail,
  loyalty,
}: {
  clientId: number;
  firstName: string;
  hasEmail: boolean;
  loyalty: ClientLoyalty;
}) {
  const [state, action, pending] = useActionState<SaveLoyaltyState, FormData>(
    saveClientLoyalty,
    {},
  );
  // What's saved now: from the last save here, else as the page loaded.
  const saved = state.loyalty ?? loyalty;
  const [ready, setReady] = useState(loyalty.ready);
  const [stamps, setStamps] = useState(loyalty.stamps);
  const changed = ready !== saved.ready || stamps !== saved.stamps;

  if (!hasEmail) {
    return (
      <p className="muted">
        The loyalty card goes by email. Add {firstName}&apos;s with Edit to start one.
      </p>
    );
  }

  return (
    <form action={action} className={styles.card}>
      <input type="hidden" name="id" value={clientId} />
      <input type="hidden" name="ready" value={ready} />
      <input type="hidden" name="stamps" value={stamps} />

      <Stepper
        label="Rewards ready"
        hint={`$${loyalty.amount} off each, one per appointment`}
        value={ready}
        max={MOST}
        onChange={setReady}
      />
      <Stepper
        label="Stamps on the card"
        hint={`${loyalty.needed} stamps make a reward`}
        value={stamps}
        // The last stamp turns the card into a reward.
        max={ready < MOST ? loyalty.needed : loyalty.needed - 1}
        onChange={(n) => {
          if (n === loyalty.needed) {
            setReady(ready + 1);
            setStamps(0);
          } else setStamps(n);
        }}
      />

      <p className={styles.used}>
        {saved.used === 0
          ? "No rewards used yet."
          : `${saved.used} ${saved.used === 1 ? "reward" : "rewards"} used or booked.`}
        {loyalty.thanks > 0 &&
          ` Also ${loyalty.thanks} ${loyalty.thanks === 1 ? "thank-you" : "thank-yous"} waiting for sending a friend.`}
      </p>

      {state.error && (
        <div className="notice notice-error" role="alert">
          {state.error}
        </div>
      )}
      <div className={styles.foot}>
        <button type="submit" className="btn btn-sm" disabled={pending || !changed}>
          {pending ? "Saving…" : "Save rewards"}
        </button>
        <span role="status" className={styles.note}>
          {changed
            ? `${firstName} sees this on their card once you save.`
            : state.loyalty
              ? "Saved."
              : ""}
        </span>
      </div>
    </form>
  );
}

function Stepper({
  label,
  hint,
  value,
  max,
  onChange,
}: {
  label: string;
  hint: string;
  value: number;
  max: number;
  onChange: (n: number) => void;
}) {
  return (
    <div className={styles.row} role="group" aria-label={label}>
      <span>
        <span className={styles.label}>{label}</span>
        <span className={styles.hint}>{hint}</span>
      </span>
      <span className={styles.stepper}>
        <button
          type="button"
          aria-label={`${label}: one less`}
          disabled={value <= 0}
          onClick={() => onChange(value - 1)}
        >
          <Sign />
        </button>
        <output aria-live="polite">{value}</output>
        <button
          type="button"
          aria-label={`${label}: one more`}
          disabled={value >= max}
          onClick={() => onChange(value + 1)}
        >
          <Sign plus />
        </button>
      </span>
    </div>
  );
}

const Sign = ({ plus = false }: { plus?: boolean }) => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
    <path d={plus ? "M5 12h14M12 5v14" : "M5 12h14"} />
  </svg>
);
