"use client";

import { useRef, useState, useTransition } from "react";
import { cropTo, openPhoto, PhotoCropper, type Crop } from "./photo-cropper";
import { savePortrait, saveProfileDetails } from "./site-actions";
import styles from "./site.module.css";

/** The shape of the photo on the About page. */
const ASPECT = 4 / 5;

type Details = { phone: string; email: string; payTo: string; instagram: string; bio: string };

/** The Profile tab: her photo, contact details and About page. */
export function ProfileForm({
  details,
  portrait,
  customPortrait,
}: {
  details: Details;
  portrait: string | null;
  /** She has replaced the original photo. */
  customPortrait: boolean;
}) {
  const [values, setValues] = useState(details);
  const [message, setMessage] = useState<{ error?: string; saved?: boolean }>({});
  const [saving, start] = useTransition();

  const field = (key: keyof Details) => ({
    value: values[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setValues({ ...values, [key]: e.target.value });
      setMessage({});
    },
  });

  return (
    <div className={styles.tab}>
      <section>
        <h2 className={styles.heading}>Your photo</h2>
        <Portrait src={portrait} custom={customPortrait} />
      </section>

      <form
        className={styles.form}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const error = await saveProfileDetails(values);
            setMessage(error ? { error } : { saved: true });
          });
        }}
      >
        <h2 className={styles.heading}>Contact details</h2>
        <div className={styles.pair}>
          <label className="field">
            <span className="label">Phone</span>
            <input className="input" type="tel" autoComplete="off" {...field("phone")} />
          </label>
          <label className="field">
            <span className="label">Instagram</span>
            <input className="input" autoCapitalize="none" autoComplete="off" spellCheck={false} {...field("instagram")} />
          </label>
          <label className="field">
            <span className="label">Email clients write to</span>
            <input className="input" type="email" autoComplete="off" {...field("email")} />
          </label>
          <label className="field">
            <span className="label">Email for e-transfers</span>
            <input className="input" type="email" autoComplete="off" {...field("payTo")} />
            <span className={styles.note}>
              Clients send deposits here, so check it&apos;s right.
            </span>
          </label>
        </div>

        <h2 className={styles.heading}>About you</h2>
        <label className="field">
          <span className="label">Leave an empty line between paragraphs</span>
          <textarea className={`textarea ${styles.bio}`} {...field("bio")} />
        </label>

        {message.error && (
          <div className="notice notice-error" role="alert">
            {message.error}
          </div>
        )}
        {message.saved && (
          <div className="notice notice-success" role="status">
            Saved. The website is updated.
          </div>
        )}
        <div>
          <button type="submit" className="btn" disabled={saving}>
            {saving ? "Saving…" : "Save"}
          </button>
        </div>
      </form>
    </div>
  );
}

function Portrait({ src, custom }: { src: string | null; custom: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [crop, setCrop] = useState<Crop | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();

  function save(photo: Crop | null) {
    setError(null);
    start(async () => {
      try {
        const jpeg = photo ? (await cropTo(photo, ASPECT, [1000]))[0] : null;
        const problem = await savePortrait(jpeg);
        if (problem) setError(problem);
        else setCrop(null);
      } catch {
        setError("The photo couldn't be saved. Check your connection and try again.");
      }
    });
  }

  return (
    <div className={styles.portrait}>
      {crop ? (
        <PhotoCropper crop={crop} aspect={ASPECT} label="Your photo" onChange={setCrop} />
      ) : (
        src && (
          // eslint-disable-next-line @next/next/no-img-element -- one small admin preview
          <img src={src} alt="Your photo on the website" className={styles.portraitNow} />
        )
      )}
      <div className={styles.actions}>
        {crop ? (
          <>
            <button type="button" className="btn" disabled={busy} onClick={() => save(crop)}>
              {busy ? "Saving…" : "Use this photo"}
            </button>
            <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => setCrop(null)}>
              Cancel
            </button>
          </>
        ) : (
          <>
            <button type="button" className="btn btn-outline" onClick={() => input.current?.click()}>
              Change photo
            </button>
            {custom && (
              <button
                type="button"
                className="btn btn-ghost"
                disabled={busy}
                onClick={() => {
                  if (window.confirm("Go back to the original photo? This one will be deleted.")) save(null);
                }}
              >
                Use the original
              </button>
            )}
          </>
        )}
      </div>
      {error && (
        <div className="notice notice-error" role="alert">
          {error}
        </div>
      )}
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          setError(null);
          try {
            setCrop(await openPhoto(file));
          } catch {
            setError("That photo couldn't be opened. Try another.");
          }
        }}
      />
    </div>
  );
}
