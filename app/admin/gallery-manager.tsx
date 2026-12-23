"use client";

import { useRef, useState, useTransition } from "react";
import { Dialog } from "./dialog";
import { cropTo, openPhoto, PhotoCropper, type Crop } from "./photo-cropper";
import { addGalleryPhoto, deletePhotoForGood, movePhotoFirst, removePhoto } from "./site-actions";
import styles from "./site.module.css";

/** Matches the photos already there, so the slider keeps one shape. */
const ASPECT = 4 / 3;
/** How many the homepage shows. */
const ON_HOME = 4;

export type GalleryEntry = {
  key: string;
  src: string;
  caption: string;
  compares: boolean;
  uploaded: boolean;
  removed: boolean;
};

/** The Gallery tab: add photos, choose which come first, take them down. */
export function GalleryManager({
  photos,
  services,
}: {
  photos: GalleryEntry[];
  services: { slug: string; name: string }[];
}) {
  const [adding, setAdding] = useState(false);
  const [busy, start] = useTransition();
  const shown = photos.filter((p) => !p.removed);
  const removed = photos.filter((p) => p.removed);

  return (
    <div className={styles.tab}>
      <div className={styles.introRow}>
        <p className={styles.intro}>
          The first {ON_HOME} also show on the homepage. Only add photos of
          clients who agreed to it. Their intake form says if they did.
        </p>
        <button type="button" className="btn" onClick={() => setAdding(true)}>
          Add photo
        </button>
      </div>

      {shown.length === 0 && <p className="muted">No photos on the website.</p>}
      <ul className={styles.photos}>
        {shown.map((p, i) => (
          <li key={p.key} className={styles.photo}>
            <Thumb photo={p} />
            <span className={styles.photoName}>{p.caption}</span>
            <span className={styles.rowSub}>
              {p.compares ? "Before and after" : "One photo"}
              {i < ON_HOME && ", on the homepage"}
            </span>
            <span className={styles.photoActions}>
              {i > 0 && (
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled={busy}
                  onClick={() => start(() => movePhotoFirst(p.key))}
                  aria-label={`Show ${p.caption} first`}
                >
                  Show first
                </button>
              )}
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={busy}
                onClick={() => start(() => removePhoto(p.key, true))}
                aria-label={`Take ${p.caption} down`}
              >
                Take down
              </button>
            </span>
          </li>
        ))}
      </ul>

      {removed.length > 0 && (
        <section>
          <h2 className={styles.heading}>Taken down</h2>
          <ul className={styles.photos}>
            {removed.map((p) => (
              <li key={p.key} className={styles.photo}>
                <Thumb photo={p} />
                <span className={styles.photoName}>{p.caption}</span>
                <span className={styles.photoActions}>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    disabled={busy}
                    onClick={() => start(() => removePhoto(p.key, false))}
                    aria-label={`Put ${p.caption} back`}
                  >
                    Put back
                  </button>
                  {p.uploaded && (
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      disabled={busy}
                      onClick={() => {
                        if (window.confirm(`Delete this ${p.caption} photo for good? It can't be brought back.`)) {
                          start(() => deletePhotoForGood(p.key));
                        }
                      }}
                      aria-label={`Delete ${p.caption} for good`}
                    >
                      Delete
                    </button>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {adding && <AddPhoto services={services} onClose={() => setAdding(false)} />}
    </div>
  );
}

const Thumb = ({ photo }: { photo: GalleryEntry }) => (
  // eslint-disable-next-line @next/next/no-img-element -- a private page; one she has taken down isn't public to optimise
  <img src={photo.src} alt="" className={styles.thumb} loading="lazy" />
);

function AddPhoto({
  services,
  onClose,
}: {
  services: { slug: string; name: string }[];
  onClose: () => void;
}) {
  const [after, setAfter] = useState<Crop | null>(null);
  const [before, setBefore] = useState<Crop | null>(null);
  const [lineUp, setLineUp] = useState(true);
  const [service, setService] = useState("");
  const [caption, setCaption] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, start] = useTransition();

  function save() {
    if (!after) return setError("Add the finished photo first.");
    if (!service) return setError("Pick the service it shows.");
    setError(null);
    start(async () => {
      try {
        const [full, small] = await cropTo(after, ASPECT, [1400, 640]);
        const was = before ? await cropTo(before, ASPECT, [1400]) : null;
        const problem = await addGalleryPhoto({
          after: { full, small },
          before: was && { full: was[0], small: "" },
          service,
          caption,
        });
        if (problem) setError(problem);
        else onClose();
      } catch {
        setError("The photo couldn't be saved. Check your connection and try again.");
      }
    });
  }

  return (
    <Dialog
      title="Add a photo"
      onClose={onClose}
      foot={
        <button type="button" className="btn" onClick={save} disabled={saving}>
          {saving ? "Adding…" : "Add to the website"}
        </button>
      }
    >
      <div className={styles.form}>
        <Pick label="Finished result" crop={after} onChange={setAfter} onError={setError} />
        {after && (
          <>
            <Pick
              label="Before (optional)"
              crop={before}
              guide={lineUp ? after : null}
              onChange={setBefore}
              onError={setError}
            />
            {before && (
              <label className={styles.check}>
                <input type="checkbox" checked={lineUp} onChange={(e) => setLineUp(e.target.checked)} />
                <span>
                  Show the finished photo faintly on top
                  <span className={styles.note}>
                    Move and zoom the before until the brows or eyes line up.
                    Clients slide between the two.
                  </span>
                </span>
              </label>
            )}
          </>
        )}
        <label className="field">
          <span className="label">Service</span>
          <select className="select" value={service} onChange={(e) => setService(e.target.value)}>
            <option value="">Pick one</option>
            {services.map((s) => (
              <option key={s.slug} value={s.slug}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="label">Name under the photo (optional)</span>
          <input
            className="input"
            maxLength={60}
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder={services.find((s) => s.slug === service)?.name ?? "The service's name"}
          />
        </label>
        {error && (
          <div className="notice notice-error" role="alert">
            {error}
          </div>
        )}
      </div>
    </Dialog>
  );
}

function Pick({
  label,
  crop,
  guide,
  onChange,
  onError,
}: {
  label: string;
  crop: Crop | null;
  guide?: Crop | null;
  onChange: (crop: Crop | null) => void;
  onError: (error: string | null) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div>
      <div className={styles.pickHead}>
        <span className="label">{label}</span>
        {crop && (
          <span className={styles.actions}>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => input.current?.click()}>
              Change
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => onChange(null)}>
              Remove
            </button>
          </span>
        )}
      </div>
      {crop ? (
        <PhotoCropper crop={crop} aspect={ASPECT} label={label} guide={guide} onChange={onChange} />
      ) : (
        <button type="button" className={styles.pick} onClick={() => input.current?.click()}>
          Choose a photo
        </button>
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
          onError(null);
          try {
            onChange(await openPhoto(file));
          } catch {
            onError("That photo couldn't be opened. Try another.");
          }
        }}
      />
    </div>
  );
}
