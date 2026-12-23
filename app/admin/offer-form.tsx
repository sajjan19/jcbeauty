"use client";

import { useActionState, useState, useTransition } from "react";
import { addDays, formatDateLong } from "@/lib/time";
import { announceOffer, extendOffer, removeOffer, saveOffer, stopOffer, type OfferFormState } from "./promo-actions";
import styles from "./offers.module.css";

type ServiceOption = { slug: string; name: string; price: number; category: string };

/** The "New offer" form on the Offers tab. */
export function OfferForm({
  services,
  today,
}: {
  services: ServiceOption[];
  today: string;
}) {
  const [state, action, pending] = useActionState<OfferFormState, FormData>(saveOffer, {});
  const [kind, setKind] = useState<"amount" | "percent">("amount");
  const [value, setValue] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  // Remounts the form after a save, so it comes back empty.
  const [round, setRound] = useState(0);
  const [lastDone, setLastDone] = useState<string | undefined>(undefined);
  if (state.done && state.done !== lastDone) {
    setLastDone(state.done);
    setRound((r) => r + 1);
    setValue("");
    setPicked([]);
  }

  const amount = Number(value);
  const example = services.find((s) => picked.length === 0 || picked.includes(s.slug));
  const preview =
    example && Number.isInteger(amount) && amount > 0
      ? `${example.name}: $${example.price} → $${Math.max(
          0,
          example.price -
            Math.min(
              example.price,
              kind === "amount" ? amount : Math.round((example.price * amount) / 100),
            ),
        )}`
      : null;

  return (
    <form key={round} action={action} className={styles.form}>
      <div className={styles.formGrid}>
        <label className="field">
          <span className="label">Name clients see</span>
          <input
            className="input"
            name="title"
            placeholder="January lash special"
            maxLength={60}
            required
          />
        </label>

        <div className="field">
          <span className="label">How much off</span>
          <div className={styles.valueRow}>
            <div className={styles.segmented} role="radiogroup" aria-label="Dollars or percent">
              <label className={kind === "amount" ? styles.segOn : ""}>
                <input
                  type="radio"
                  name="kind"
                  value="amount"
                  checked={kind === "amount"}
                  onChange={() => setKind("amount")}
                />
                $
              </label>
              <label className={kind === "percent" ? styles.segOn : ""}>
                <input
                  type="radio"
                  name="kind"
                  value="percent"
                  checked={kind === "percent"}
                  onChange={() => setKind("percent")}
                />
                %
              </label>
            </div>
            <input
              className="input"
              name="value"
              type="number"
              inputMode="numeric"
              min={1}
              max={kind === "percent" ? 100 : 500}
              step={1}
              placeholder={kind === "amount" ? "5" : "15"}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              required
            />
          </div>
        </div>

        <label className="field">
          <span className="label">First day</span>
          <input className="input" name="starts" type="date" defaultValue={today} min={today} required />
        </label>
        <label className="field">
          <span className="label">Last day</span>
          <input className="input" name="ends" type="date" min={today} required />
        </label>
      </div>

      <fieldset className={styles.services}>
        <legend className="label">
          Which services <span className={styles.hint}>(none ticked = every service)</span>
        </legend>
        <div className={styles.serviceGrid}>
          {services.map((s) => (
            <label key={s.slug} className={styles.serviceOption}>
              <input
                type="checkbox"
                name="services"
                value={s.slug}
                checked={picked.includes(s.slug)}
                onChange={(e) =>
                  setPicked((p) =>
                    e.target.checked ? [...p, s.slug] : p.filter((x) => x !== s.slug),
                  )
                }
              />
              <span>{s.name}</span>
              <span className={styles.servicePrice}>${s.price}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <label className="field">
        <span className="label">
          Small print <span className={styles.hint}>(optional)</span>
        </span>
        <input
          className="input"
          name="details"
          maxLength={200}
          placeholder="For appointments in January. Can't be combined with the loyalty reward."
        />
      </label>

      {state.error && (
        <div className="notice notice-error" role="alert">
          {state.error}
        </div>
      )}
      {state.done && !pending && (
        <div className="notice notice-success" role="status">
          {state.done}
        </div>
      )}

      <div className={styles.formFoot}>
        <button type="submit" className="btn" disabled={pending}>
          {pending ? "Saving…" : "Save Offer"}
        </button>
        {preview && <span className={styles.preview}>{preview}</span>}
      </div>
    </form>
  );
}

/** Extend, end (from today) or delete, on each offer in the list. */
export function OfferActions({
  id,
  title,
  live,
  starts,
  ends,
  today,
  notifyCount,
}: {
  id: number;
  title: string;
  live: boolean;
  starts: string;
  ends: string;
  today: string;
  /** Clients who would be notified; 0 hides the button. */
  notifyCount: number;
}) {
  const [pending, start] = useTransition();
  const [extending, setExtending] = useState(false);
  const [newEnd, setNewEnd] = useState(ends);
  const [error, setError] = useState<string | null>(null);
  // Extra days count on from the last day, or from today once it's over.
  const from = ends < today ? today : ends;
  const earliest = starts > today ? starts : today;

  function openExtend() {
    setNewEnd(addDays(from, 7));
    setError(null);
    setExtending(true);
  }

  if (extending) {
    return (
      <form
        className={styles.extend}
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const problem = await extendOffer(id, newEnd);
            setError(problem);
            if (!problem) setExtending(false);
          });
        }}
      >
        <div className={styles.extendQuick} role="group" aria-label="Add time">
          {[
            [7, "1 more week"],
            [14, "2 more weeks"],
            [28, "4 more weeks"],
          ].map(([days, label]) => {
            const day = addDays(from, Number(days));
            return (
              <button
                key={days}
                type="button"
                className={styles.quick}
                aria-pressed={newEnd === day}
                onClick={() => setNewEnd(day)}
              >
                {label}
              </button>
            );
          })}
        </div>
        <label className="field">
          <span className="label">New last day</span>
          <input
            className="input"
            type="date"
            value={newEnd}
            min={earliest}
            onChange={(e) => setNewEnd(e.target.value)}
            required
          />
        </label>
        {newEnd && (
          <p className={styles.extendNote}>
            For appointments up to {formatDateLong(newEnd)}. Appointments
            already booked keep their price.
          </p>
        )}
        {error && (
          <div className="notice notice-error" role="alert">
            {error}
          </div>
        )}
        <div className={styles.extendFoot}>
          <button type="submit" className="btn btn-sm" disabled={pending || newEnd === ends}>
            {pending ? "Saving…" : "Save"}
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={pending}
            onClick={() => setExtending(false)}
          >
            Cancel
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className={styles.rowActions}>
      <button
        type="button"
        className="btn btn-ghost btn-sm"
        disabled={pending}
        aria-label={`${live ? "Extend" : "Bring back"} “${title}”`}
        onClick={openExtend}
      >
        {live ? "Extend" : "Bring back"}
      </button>
      {notifyCount > 0 && (
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          disabled={pending}
          onClick={() => {
            const who = `${notifyCount} ${notifyCount === 1 ? "client" : "clients"}`;
            if (confirm(`Send a notification about “${title}” to ${who}? This can only be done once.`)) {
              start(() => announceOffer(id));
            }
          }}
        >
          Notify clients
        </button>
      )}
      {live && (
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          disabled={pending}
          onClick={() => {
            if (confirm(`End “${title}” now? Appointments already booked keep the offer.`)) {
              start(() => stopOffer(id));
            }
          }}
        >
          End now
        </button>
      )}
      <button
        type="button"
        className="btn btn-ghost btn-sm"
        disabled={pending}
        onClick={() => {
          if (confirm(`Delete “${title}”? Appointments already booked keep their price.`)) {
            start(() => removeOffer(id));
          }
        }}
      >
        Delete
      </button>
    </div>
  );
}
