"use client";

import { useState, useTransition } from "react";
import {
  confirmNewEmail,
  saveMyCare,
  saveMyDetails,
  sendNewEmailCode,
} from "../my-actions";
import styles from "../page.module.css";

type Said = { ok: boolean; text: string } | null;

function Saying({ said }: { said: Said }) {
  if (!said) return null;
  return (
    <p className={said.ok ? styles.saved : "error-text"} role={said.ok ? "status" : "alert"}>
      {said.text}
    </p>
  );
}

/** Name, phone and email, each changed by the client themselves. */
export function DetailsForm({
  name,
  phone,
  email,
}: {
  name: string;
  phone: string;
  email: string;
}) {
  // Straight to the fields if we don't know them yet.
  const [open, setOpen] = useState<"details" | "email" | null>(name ? null : "details");
  const [said, setSaid] = useState<Said>(null);
  const [busy, start] = useTransition();

  // Changing the email: the new address, then the code sent to it.
  const [next, setNext] = useState("");
  const [codeSent, setCodeSent] = useState(false);

  function show(which: "details" | "email" | null) {
    setOpen(which);
    setSaid(null);
    setNext("");
    setCodeSent(false);
  }

  function run(work: () => Promise<string | null>, after: () => void) {
    setSaid(null);
    start(async () => {
      const problem = await work();
      if (problem) setSaid({ ok: false, text: problem });
      else after();
    });
  }

  const cancel = (
    <button type="button" className="btn btn-ghost btn-sm" onClick={() => show(null)}>
      Never mind
    </button>
  );

  if (open === "details") {
    return (
      <form
        className={styles.editCard}
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          run(
            () => saveMyDetails(String(data.get("name")), String(data.get("phone"))),
            () => {
              show(null);
              setSaid({ ok: true, text: "Saved." });
            },
          );
        }}
      >
        <label className="field">
          <span className="label">Name</span>
          <input className="input" name="name" defaultValue={name} maxLength={100} autoComplete="name" required />
        </label>
        <label className="field">
          <span className="label">Phone</span>
          <input className="input" name="phone" type="tel" defaultValue={phone} maxLength={40} autoComplete="tel" required />
        </label>
        <Saying said={said} />
        <div className={styles.editButtons}>
          <button type="submit" className="btn btn-sm" disabled={busy}>
            {busy ? "Saving…" : "Save"}
          </button>
          {name && cancel}
        </div>
      </form>
    );
  }

  if (open === "email") {
    return (
      <form
        className={styles.editCard}
        onSubmit={(e) => {
          e.preventDefault();
          if (!codeSent) return run(() => sendNewEmailCode(next), () => setCodeSent(true));
          const code = String(new FormData(e.currentTarget).get("code"));
          run(
            () => confirmNewEmail(next, code),
            () => {
              show(null);
              setSaid({ ok: true, text: "Your email is changed. Use it to sign in from now on." });
            },
          );
        }}
      >
        {codeSent ? (
          <label key="code" className="field">
            <span className="label">Code</span>
            <input
              className={`input ${styles.codeInput}`}
              name="code"
              autoComplete="one-time-code"
              inputMode="numeric"
              maxLength={7}
              required
              autoFocus
            />
            <p className="hint">I&apos;ve sent a 6-digit code to {next}.</p>
          </label>
        ) : (
          <label key="email" className="field">
            <span className="label">New email</span>
            <input
              className="input"
              type="email"
              value={next}
              onChange={(e) => setNext(e.target.value)}
              autoComplete="email"
              required
              autoFocus
            />
            <p className="hint">
              You sign in with your email, so I&apos;ll send a code to the new one
              first.
            </p>
          </label>
        )}
        <Saying said={said} />
        <div className={styles.editButtons}>
          <button type="submit" className="btn btn-sm" disabled={busy}>
            {codeSent ? "Change my email" : "Send me a code"}
          </button>
          {cancel}
        </div>
      </form>
    );
  }

  return (
    <>
      <dl className={styles.detailList}>
        {[
          ["Name", name],
          ["Phone", phone],
          ["Email", email],
        ].map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <Saying said={said} />
      <div className={styles.editButtons}>
        <button type="button" className="btn btn-outline btn-sm" onClick={() => show("details")}>
          Edit name or phone
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => show("email")}>
          Change email
        </button>
      </div>
    </>
  );
}

/** Allergies and preferences, kept for every visit. */
export function CareForm({
  allergies,
  preferences,
}: {
  allergies: string;
  preferences: string;
}) {
  const [said, setSaid] = useState<Said>(null);
  const [busy, start] = useTransition();
  return (
    <form
      className={styles.editCard}
      onChange={() => setSaid(null)}
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        start(async () => {
          const problem = await saveMyCare(
            String(data.get("allergies")),
            String(data.get("preferences")),
          );
          setSaid(
            problem
              ? { ok: false, text: problem }
              : { ok: true, text: "Saved. Japman sees this with each appointment." },
          );
        });
      }}
    >
      <label className="field">
        <span className="label">Allergies and sensitivities</span>
        <textarea
          className={`textarea ${styles.shortArea}`}
          name="allergies"
          defaultValue={allergies}
          maxLength={500}
          placeholder="Latex, tint, adhesives"
        />
      </label>
      <label className="field">
        <span className="label">How you like things</span>
        <textarea
          className={`textarea ${styles.shortArea}`}
          name="preferences"
          defaultValue={preferences}
          maxLength={500}
          placeholder="A lighter tint, a softer arch"
        />
      </label>
      <Saying said={said} />
      <div className={styles.editButtons}>
        <button type="submit" className="btn btn-sm" disabled={busy}>
          {busy ? "Saving…" : "Save"}
        </button>
      </div>
    </form>
  );
}
