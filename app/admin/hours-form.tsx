"use client";

import { useActionState, useEffect, useState } from "react";
import type { DayHours } from "@/lib/content";
import { updateHours, type HoursState } from "./actions";
import styles from "./page.module.css";

const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
/** Monday first, the way she thinks about her week. */
const ORDER = [1, 2, 3, 4, 5, 6, 0];

/** Opens a pop-up to change her regular weekly hours. */
export function EditHoursButton({
  hours,
}: {
  hours: Record<number, DayHours>;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        className="btn btn-outline btn-sm"
        onClick={() => setOpen(true)}
      >
        Change Hours
      </button>
      {open && <HoursDialog hours={hours} onClose={() => setOpen(false)} />}
    </>
  );
}

function HoursDialog({
  hours,
  onClose,
}: {
  hours: Record<number, DayHours>;
  onClose: () => void;
}) {
  const [state, action, pending] = useActionState<HoursState, FormData>(
    updateHours,
    {},
  );
  // Which days are ticked open, so a closed day's times grey out.
  const [openDays, setOpenDays] = useState<Record<number, boolean>>(() =>
    Object.fromEntries(ORDER.map((d) => [d, hours[d] !== null])),
  );

  // Close on Escape, and stop the page behind the pop-up scrolling.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose]);

  return (
    <div
      className={styles.overlay}
      role="dialog"
      aria-modal="true"
      aria-label="Change your hours"
      onClick={onClose}
    >
      <div
        className={styles.contactDialog}
        onClick={(e) => e.stopPropagation()}
      >
        <div className={styles.dialogHead}>
          <div>
            <p className={styles.dialogTitle}>Your hours</p>
            <span className={styles.dialogSub}>
              The hours clients can book, every week.
            </span>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            aria-label="Close"
            autoFocus
          >
            ✕
          </button>
        </div>

        <div className={styles.dialogBody}>
          <form action={action}>
            {state.error && (
              <div className="notice notice-error" role="alert">
                {state.error}
              </div>
            )}
            {state.done && (
              <div className="notice notice-success" role="status">
                {state.done}
              </div>
            )}

            <ul className={styles.hoursEditList}>
              {ORDER.map((day) => {
                const isOpen = openDays[day];
                const h = hours[day];
                return (
                  <li key={day} className={styles.hoursEditRow}>
                    <label className={styles.hoursEditDay}>
                      <input
                        type="checkbox"
                        name={`open-${day}`}
                        checked={isOpen}
                        onChange={(e) =>
                          setOpenDays((prev) => ({
                            ...prev,
                            [day]: e.target.checked,
                          }))
                        }
                      />
                      {DAY_NAMES[day]}
                    </label>
                    {isOpen ? (
                      <span className={styles.hoursEditTimes}>
                        <input
                          className="input"
                          type="time"
                          name={`from-${day}`}
                          defaultValue={h?.open ?? "10:00"}
                          step={900}
                          aria-label={`${DAY_NAMES[day]} start`}
                          required
                        />
                        <span className="muted">to</span>
                        <input
                          className="input"
                          type="time"
                          name={`to-${day}`}
                          defaultValue={h?.close ?? "18:00"}
                          step={900}
                          aria-label={`${DAY_NAMES[day]} finish`}
                          required
                        />
                      </span>
                    ) : (
                      <span className="muted">Closed</span>
                    )}
                  </li>
                );
              })}
            </ul>

            <p className={styles.blockHint}>
              Appointments already booked stay booked. For a one-off day off,
              use Block Time instead.
            </p>

            <div className={styles.dialogFoot}>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={onClose}
              >
                Close
              </button>
              <button type="submit" className="btn" disabled={pending}>
                {pending ? "Saving…" : "Save Hours"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
