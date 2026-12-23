"use client";

import { useRef } from "react";
import styles from "./site.module.css";

/** A picked photo and which part of it to keep. */
export type Crop = {
  url: string;
  /** Its size in pixels, the right way up. */
  width: number;
  height: number;
  /** Which part shows, from 0 (left or top) to 1. */
  x: number;
  y: number;
  zoom: number;
};

/** Opens a picked file. Throws if the browser can't read it. */
export async function openPhoto(file: File): Promise<Crop> {
  const url = URL.createObjectURL(file);
  try {
    const img = await load(url);
    return { url, width: img.naturalWidth, height: img.naturalHeight, x: 0.5, y: 0.5, zoom: 1 };
  } catch (err) {
    URL.revokeObjectURL(url);
    throw err;
  }
}

async function load(url: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = url;
  await img.decode();
  return img;
}

/** How big the photo is beside its frame, where the frame is 1 by 1. */
function scale(crop: Crop, aspect: number) {
  const ratio = crop.width / crop.height / aspect;
  return { w: Math.max(1, ratio) * crop.zoom, h: Math.max(1, 1 / ratio) * crop.zoom };
}

/**
 * The part in the frame as a JPEG at each width. Drawing it afresh also
 * leaves behind anything hidden in the file, such as where it was taken.
 */
export async function cropTo(crop: Crop, aspect: number, widths: number[]): Promise<string[]> {
  const img = await load(crop.url);
  const { w, h } = scale(crop, aspect);
  const sw = crop.width / w;
  const sh = crop.height / h;
  return widths.map((width) => {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = Math.round(width / aspect);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("No canvas");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(
      img,
      (crop.width - sw) * crop.x,
      (crop.height - sh) * crop.y,
      sw,
      sh,
      0,
      0,
      canvas.width,
      canvas.height,
    );
    // A very detailed photo is squeezed harder to stay quick to load.
    let jpeg = canvas.toDataURL("image/jpeg", 0.85);
    if (jpeg.length > 1_200_000) jpeg = canvas.toDataURL("image/jpeg", 0.65);
    return jpeg;
  });
}

const clamp = (n: number) => Math.min(1, Math.max(0, n));

/** Drag the photo to move it in its frame; the slider zooms. */
export function PhotoCropper({
  crop,
  aspect,
  label,
  guide,
  onChange,
}: {
  crop: Crop;
  aspect: number;
  label: string;
  /** Another photo shown faintly on top, to line this one up with. */
  guide?: Crop | null;
  onChange: (crop: Crop) => void;
}) {
  const last = useRef<{ x: number; y: number } | null>(null);
  const { w, h } = scale(crop, aspect);

  /** Moves the photo by a share of the frame's width and height. */
  function move(dx: number, dy: number) {
    onChange({
      ...crop,
      x: w > 1 ? clamp(crop.x - dx / (w - 1)) : 0.5,
      y: h > 1 ? clamp(crop.y - dy / (h - 1)) : 0.5,
    });
  }

  return (
    <div className={styles.cropper}>
      <div
        className={styles.frame}
        style={{ aspectRatio: aspect }}
        tabIndex={0}
        role="group"
        aria-label={`${label}: drag to move it, or use the arrow keys`}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          last.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerMove={(e) => {
          if (!last.current) return;
          const box = e.currentTarget.getBoundingClientRect();
          move((e.clientX - last.current.x) / box.width, (e.clientY - last.current.y) / box.height);
          last.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerUp={() => {
          last.current = null;
        }}
        onPointerCancel={() => {
          last.current = null;
        }}
        onKeyDown={(e) => {
          const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[
            e.key
          ];
          if (!by) return;
          e.preventDefault();
          move(by[0] * 0.02, by[1] * 0.02);
        }}
      >
        <Layer crop={crop} aspect={aspect} />
        {guide && <Layer crop={guide} aspect={aspect} faint />}
      </div>
      <label className={styles.zoom}>
        <span>Zoom</span>
        <input
          type="range"
          min={1}
          max={4}
          step={0.01}
          value={crop.zoom}
          onChange={(e) => onChange({ ...crop, zoom: Number(e.target.value) })}
        />
      </label>
    </div>
  );
}

function Layer({ crop, aspect, faint }: { crop: Crop; aspect: number; faint?: boolean }) {
  const { w, h } = scale(crop, aspect);
  return (
    // eslint-disable-next-line @next/next/no-img-element -- a file on her device, not yet uploaded
    <img
      src={crop.url}
      alt=""
      draggable={false}
      style={{
        width: `${w * 100}%`,
        height: `${h * 100}%`,
        left: `${(1 - w) * crop.x * 100}%`,
        top: `${(1 - h) * crop.y * 100}%`,
        opacity: faint ? 0.45 : 1,
      }}
    />
  );
}
