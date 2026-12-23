"use client";

import { useState, useTransition } from "react";
import { serviceCategories, type Service } from "@/lib/content";
import { formatDuration } from "@/lib/time";
import { Dialog } from "./dialog";
import { saveService } from "./site-actions";
import styles from "./site.module.css";

type Item = Service & { hidden: boolean };

/** The Services & prices tab: what each costs, how long, and if it's on. */
export function ServicesTab({ services }: { services: Item[] }) {
  const [editing, setEditing] = useState<Item | null>(null);

  return (
    <div className={styles.tab}>
      <p className={styles.intro}>
        Changes show on the website straight away. Appointments already booked
        keep the price and length they were booked at.
      </p>
      {serviceCategories.map((category) => (
        <section key={category.id}>
          <h2 className={styles.heading}>{category.label}</h2>
          <ul className={styles.list}>
            {services
              .filter((s) => s.category === category.id)
              .map((s) => (
                <li key={s.slug} className={styles.row}>
                  <span className={styles.rowMain}>
                    <span className={styles.rowTitle}>{s.name}</span>
                    <span className={styles.rowSub}>
                      ${s.price}, {formatDuration(s.durationMinutes)}
                    </span>
                    {s.hidden && <span className={styles.off}>Hidden from the website</span>}
                  </span>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => setEditing(s)}
                    aria-label={`Edit ${s.name}`}
                  >
                    Edit
                  </button>
                </li>
              ))}
          </ul>
        </section>
      ))}
      {editing && <EditService service={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function EditService({ service, onClose }: { service: Item; onClose: () => void }) {
  const [price, setPrice] = useState(String(service.price));
  const [length, setLength] = useState(String(service.durationMinutes));
  const [shown, setShown] = useState(!service.hidden);
  const [error, setError] = useState<string | null>(null);
  const [saving, start] = useTransition();

  function save() {
    setError(null);
    start(async () => {
      const problem = await saveService(service.slug, {
        price: Number(price),
        durationMinutes: Number(length),
        hidden: !shown,
      });
      if (problem) setError(problem);
      else onClose();
    });
  }

  const minutes = Number(length);
  return (
    <Dialog
      title={service.name}
      onClose={onClose}
      foot={
        <button type="submit" form="edit-service" className="btn" disabled={saving}>
          {saving ? "Saving…" : "Save"}
        </button>
      }
    >
      <form
        id="edit-service"
        className={styles.form}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <div className={styles.pair}>
          <label className="field">
            <span className="label">Price ($)</span>
            <input
              className="input"
              type="number"
              inputMode="numeric"
              min={1}
              value={price}
              onChange={(e) => setPrice(e.target.value)}
            />
          </label>
          <label className="field">
            <span className="label">Length (minutes)</span>
            <input
              className="input"
              type="number"
              inputMode="numeric"
              min={5}
              step={5}
              value={length}
              onChange={(e) => setLength(e.target.value)}
            />
          </label>
        </div>
        {minutes >= 60 && <p className={styles.note}>That&apos;s {formatDuration(minutes)}.</p>}
        <label className={styles.check}>
          <input type="checkbox" checked={shown} onChange={(e) => setShown(e.target.checked)} />
          <span>
            Show on the website
            <span className={styles.note}>
              When it&apos;s off, clients can&apos;t see or book it. You can still
              add appointments for it yourself.
            </span>
          </span>
        </label>
        {error && (
          <div className="notice notice-error" role="alert">
            {error}
          </div>
        )}
      </form>
    </Dialog>
  );
}
