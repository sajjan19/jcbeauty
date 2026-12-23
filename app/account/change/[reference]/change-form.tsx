"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { Calendar } from "@/components/calendar";
import { formatDateLong, formatTime12, parseTime } from "@/lib/time";
import { moveDays, moveTimes, sendChangeRequest } from "../../my-actions";
import styles from "../../page.module.css";

/** Move or cancel, then the new day and time. Goes to Japman to approve. */
export function ChangeForm({
  reference,
  minDate,
  maxDate,
  replacing,
}: {
  reference: string;
  minDate: string;
  maxDate: string;
  /** There's already a request waiting, which this one takes over from. */
  replacing: boolean;
}) {
  const [kind, setKind] = useState<"move" | "cancel" | null>(null);
  const [cursor, setCursor] = useState(() => {
    const [year, month] = minDate.split("-").map(Number);
    return { year, month };
  });
  const [days, setDays] = useState<Record<string, boolean>>({});
  const [date, setDate] = useState<string | null>(null);
  const [slots, setSlots] = useState<string[]>([]);
  const [time, setTime] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [loadingDays, startDays] = useTransition();
  const [loadingTimes, startTimes] = useTransition();
  const [sending, startSending] = useTransition();
  const done = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (kind !== "move") return;
    startDays(async () => setDays(await moveDays(reference, cursor.year, cursor.month)));
  }, [kind, reference, cursor.year, cursor.month]);

  // The button that was pressed has gone, so say what happened instead.
  useEffect(() => {
    if (sent) done.current?.focus();
  }, [sent]);

  function chooseDay(next: string) {
    setDate(next);
    setTime(null);
    setSlots([]);
    startTimes(async () => setSlots(await moveTimes(reference, next)));
  }

  function send() {
    setError(null);
    startSending(async () => {
      const problem = await sendChangeRequest(
        reference,
        kind === "move" ? { date: date!, time: time! } : null,
        reason,
      );
      if (!problem) return setSent(true);
      setError(problem);
      // Most likely the time went: show what's left.
      if (kind === "move" && date) chooseDay(date);
    });
  }

  if (sent) {
    return (
      <div ref={done} tabIndex={-1} className={styles.sent}>
        <h2 className={styles.sectionTitle}>Sent to Japman</h2>
        <p>
          {kind === "move"
            ? `You asked for ${formatDateLong(date!)} at ${formatTime12(parseTime(time!))}. `
            : "You asked to cancel. "}
          Your appointment stays as it is until she answers, and she&apos;ll let
          you know either way.
        </p>
        <Link href="/account" className="btn btn-sm">
          Back to my page
        </Link>
      </div>
    );
  }

  const ready = kind === "cancel" || (kind === "move" && date && time);

  return (
    <div className={styles.changeForm}>
      <div className={styles.choices} role="radiogroup" aria-label="What would you like to do?">
        {(["move", "cancel"] as const).map((k) => (
          <label key={k} className={`${styles.pick} ${kind === k ? styles.pickOn : ""}`}>
            <input
              type="radio"
              name="kind"
              value={k}
              checked={kind === k}
              onChange={() => {
                setKind(k);
                setError(null);
              }}
            />
            {k === "move" ? "Move it" : "Cancel it"}
          </label>
        ))}
      </div>

      {kind === "move" && (
        <>
          <Calendar
            year={cursor.year}
            month={cursor.month}
            availability={days}
            selected={date}
            loading={loadingDays}
            minDate={minDate}
            maxDate={maxDate}
            onSelect={chooseDay}
            onMonthChange={(year, month) => setCursor({ year, month })}
          />
          {date && (
            <div>
              <p className={styles.careFor}>{formatDateLong(date)}</p>
              {loadingTimes ? (
                <p className="muted">Loading times…</p>
              ) : slots.length === 0 ? (
                <p className="notice notice-warn">
                  No times left on this day. Please choose another.
                </p>
              ) : (
                <div className={styles.slots} role="radiogroup" aria-label="Time">
                  {slots.map((slot) => (
                    <label
                      key={slot}
                      className={`${styles.pick} ${time === slot ? styles.pickOn : ""}`}
                    >
                      <input
                        type="radio"
                        name="time"
                        value={slot}
                        checked={time === slot}
                        onChange={() => setTime(slot)}
                      />
                      {formatTime12(parseTime(slot))}
                    </label>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {ready && (
        <div>
          <label className="field">
            <span className="label">Reason (optional)</span>
            <input
              className="input"
              value={reason}
              maxLength={300}
              onChange={(e) => setReason(e.target.value)}
            />
          </label>
          <button type="button" className="btn" disabled={sending} onClick={send}>
            {sending ? "Sending…" : kind === "move" ? "Ask to move it" : "Ask to cancel it"}
          </button>
          {replacing && (
            <p className="hint">This replaces what you asked for before.</p>
          )}
        </div>
      )}
      {error && (
        <p className="error-text" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
