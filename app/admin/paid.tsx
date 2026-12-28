"use client";

import { useCallback, useState, useTransition } from "react";
import { MAX_PAID, dueFor, extraOff, received, tipOn } from "@/lib/paid";
import { Dialog } from "./dialog";
import { savePaidTotal } from "./site-actions";
import styles from "./paid.module.css";

export type PaidBooking = {
  id: number;
  client_name: string;
  service_name: string;
  price: number;
  discount: number;
  paid_total: number | null;
};

const money = (n: number) => `$${n.toLocaleString("en-CA")}`;
const STEPS = [-10, -5, 5, 10, 20];

/** "$80 $10 tip", or just the price when it's as it should be. */
function Amount({ booking }: { booking: PaidBooking }) {
  const tip = tipOn(booking);
  const off = extraOff(booking);
  return (
    <>
      <span className={styles.amount}>{money(received(booking))}</span>
      {tip > 0 && <span className={styles.note}>{money(tip)} tip</span>}
      {off > 0 && <span className={styles.note}>{money(off)} off</span>}
    </>
  );
}

/** A price she can press to say what they really paid. */
export function PaidButton({ booking }: { booking: PaidBooking }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <button
        type="button"
        className={styles.price}
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-label={`${booking.client_name} paid ${money(received(booking))}. Change it`}
      >
        <Amount booking={booking} />
      </button>
      {open && (
        <span className={styles.host}>
          <PaidDialog booking={booking} onClose={close} />
        </span>
      )}
    </>
  );
}

function PaidDialog({ booking, onClose }: { booking: PaidBooking; onClose: () => void }) {
  return (
    <Dialog
      title={booking.client_name}
      sub={booking.service_name}
      onClose={onClose}
      foot={
        <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
          Cancel
        </button>
      }
    >
      <PaidForm booking={booking} onDone={onClose} />
    </Dialog>
  );
}

/** The same, opening in place: for inside a pop-up that's already open. */
export function PaidInline({ booking }: { booking: PaidBooking }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className={styles.price}
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-label={`Paid ${money(received(booking))} for ${booking.service_name}. Change it`}
      >
        <Amount booking={booking} />
      </button>
      {open && (
        <div className={styles.inline}>
          <PaidForm booking={booking} onDone={() => setOpen(false)} />
        </div>
      )}
    </>
  );
}

function PaidForm({ booking, onDone }: { booking: PaidBooking; onDone: () => void }) {
  const due = dueFor(booking);
  const [typed, setTyped] = useState(String(received(booking)));
  const [error, setError] = useState("");
  const [saving, start] = useTransition();

  const total = /^\d+$/.test(typed.trim()) ? Number(typed) : null;
  const now = total === null ? null : { ...booking, paid_total: total };

  function change(next: string) {
    setTyped(next);
    setError("");
  }

  function save(next: number | null) {
    start(async () => {
      const problem = await savePaidTotal(booking.id, next);
      if (problem) setError(problem);
      else onDone();
    });
  }

  return (
    <form
      className={styles.form}
      onSubmit={(e) => {
        e.preventDefault();
        if (total === null) setError("Enter a whole number of dollars.");
        else save(total);
      }}
    >
      <p className={styles.due}>
        <span>Should be</span>
        <span>
          {booking.discount > 0 && <s>{money(booking.price)}</s>} <strong>{money(due)}</strong>
        </span>
      </p>

      <label className="field">
        <span className="label">What they paid in total</span>
        <span className={styles.box}>
          <span aria-hidden="true">$</span>
          <input
            className="input"
            inputMode="numeric"
            autoComplete="off"
            value={typed}
            onChange={(e) => change(e.target.value)}
          />
        </span>
      </label>
      <div className={styles.steps} role="group" aria-label="Add or take off">
        {STEPS.map((by) => (
          <button
            key={by}
            type="button"
            aria-label={by > 0 ? `Add $${by}` : `Take off $${-by}`}
            onClick={() => change(String(Math.min(MAX_PAID, Math.max(0, (total ?? due) + by))))}
          >
            {by > 0 ? "+" : "−"}${Math.abs(by)}
          </button>
        ))}
      </div>
      <p className={styles.result} role="status">
        {!now
          ? "Whole dollars only."
          : tipOn(now) > 0
            ? `That's a ${money(tipOn(now))} tip.`
            : extraOff(now) > 0
              ? `That's ${money(extraOff(now))} off.`
              : "As priced, no tip."}{" "}
        Count the deposit if they sent one.
      </p>

      {error && (
        <div className="notice notice-error" role="alert">
          {error}
        </div>
      )}
      <div className={styles.actions}>
        <button type="submit" className="btn btn-sm" disabled={saving}>
          {saving ? "Saving…" : "Save"}
        </button>
        {booking.paid_total !== null && (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            disabled={saving}
            onClick={() => save(null)}
          >
            Back to {money(due)}
          </button>
        )}
      </div>
    </form>
  );
}
