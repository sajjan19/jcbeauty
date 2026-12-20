"use client";

import { useRef, useState, useTransition } from "react";
import { deleteContactPhoto, saveContactPhoto } from "./actions";
import styles from "./avatar.module.css";

/** Warm tones from the site's palette, picked by name so each stays put. */
const TONES = ["#a68763", "#8a7d70", "#5c534b", "#b7a99a", "#7d6a55", "#9c8a76"];

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const first = parts[0][0];
  const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return (first + last).toUpperCase();
}

function toneFor(name: string): string {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return TONES[hash % TONES.length];
}

/**
 * A contact's picture: their photo, or their initials in a circle like
 * the iPhone's Contacts app when there isn't one.
 */
export function Avatar({
  name,
  photoUrl,
  size = 40,
}: {
  name: string;
  photoUrl: string | null;
  size?: number;
}) {
  return (
    <span
      className={styles.avatar}
      style={{
        width: size,
        height: size,
        fontSize: size * 0.38,
        background: photoUrl ? undefined : toneFor(name),
      }}
      aria-hidden="true"
    >
      {photoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- a private, per-user image the optimiser can't fetch
        <img src={photoUrl} alt="" width={size} height={size} />
      ) : (
        initials(name)
      )}
    </span>
  );
}

/** The square, in pixels, a photo is shrunk to: sharp at twice the size shown. */
const PHOTO_SIZE = 320;

/**
 * Shrinks a picked photo to a small square JPEG in the browser, cropped to
 * the middle, so only a few kilobytes are sent and stored.
 */
async function shrink(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = PHOTO_SIZE;
  canvas.height = PHOTO_SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No canvas");
  ctx.drawImage(
    bitmap,
    (bitmap.width - side) / 2,
    (bitmap.height - side) / 2,
    side,
    side,
    0,
    0,
    PHOTO_SIZE,
    PHOTO_SIZE,
  );
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.85);
}

/**
 * The big picture at the top of a contact, with Add Photo, Change and
 * Remove. On an iPhone, Add Photo offers the camera or the photo library.
 */
export function ContactPhoto({
  clientId,
  name,
  photoUrl,
}: {
  clientId: number;
  name: string;
  photoUrl: string | null;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, startBusy] = useTransition();
  const [removed, setRemoved] = useState(false);
  const shown = preview ?? (removed ? null : photoUrl);

  function pick(file: File | undefined) {
    if (!file) return;
    setError(null);
    startBusy(async () => {
      try {
        const dataUrl = await shrink(file);
        setPreview(dataUrl);
        setRemoved(false);
        const result = await saveContactPhoto(clientId, dataUrl);
        if (!result.ok) {
          setPreview(null);
          setError(result.error);
        }
      } catch {
        setPreview(null);
        setError("That photo couldn't be used. Try another.");
      }
    });
  }

  function remove() {
    if (!window.confirm(`Remove ${name}'s photo?`)) return;
    setError(null);
    startBusy(async () => {
      await deleteContactPhoto(clientId);
      setPreview(null);
      setRemoved(true);
    });
  }

  return (
    <div className={styles.photoBlock}>
      <button
        type="button"
        className={styles.photoButton}
        onClick={() => input.current?.click()}
        disabled={busy}
        aria-label={shown ? `Change ${name}'s photo` : `Add a photo of ${name}`}
      >
        <Avatar name={name} photoUrl={shown} size={88} />
        {busy && <span className={styles.photoBusy} aria-hidden="true" />}
      </button>
      <div className={styles.photoActions}>
        <button
          type="button"
          className={styles.photoLink}
          onClick={() => input.current?.click()}
          disabled={busy}
        >
          {shown ? "Change Photo" : "Add Photo"}
        </button>
        {shown && (
          <button
            type="button"
            className={`${styles.photoLink} ${styles.photoRemove}`}
            onClick={remove}
            disabled={busy}
          >
            Remove
          </button>
        )}
      </div>
      {error && (
        <p className={styles.photoError} role="alert">
          {error}
        </p>
      )}
      <input
        ref={input}
        type="file"
        accept="image/*"
        className={styles.photoInput}
        onChange={(e) => {
          pick(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </div>
  );
}
