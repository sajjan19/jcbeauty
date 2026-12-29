"use server";

import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { setDepositPaid } from "@/lib/deposits";
import { MESSAGES, unknownFill, type MessageKind, type Wording } from "@/lib/message-wording";
import { setPaidTotal, setRebookTexted } from "@/lib/bookings";
import { saveWording } from "@/lib/messages";
import { MAX_PAID } from "@/lib/paid";
import {
  addGalleryItem,
  changeService,
  deleteGalleryItem,
  deletePhoto,
  findService,
  getProfile,
  savePhoto,
  saveProfile,
  setPhotoRemoved,
  showPhotoFirst,
} from "@/lib/site-content";

/**
 * What Japman changes about the website itself: services, her profile, the
 * gallery and the wording of messages, plus ticking off deposits. Each
 * returns what's wrong, or null once it's saved.
 */

type Result = Promise<string | null>;

/** Every page shows some of this, so they're all refreshed. */
const refreshSite = () => revalidatePath("/", "layout");

const EMAIL_RE = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;

/* ── Deposits ──────────────────────────────────────────── */

export async function markDeposit(id: number, paid: boolean): Promise<void> {
  await requireAdmin();
  if (!Number.isInteger(id)) return;
  setDepositPaid(id, paid === true);
  revalidatePath("/admin");
}

/** What they really paid, with a tip or some off. Null puts the price back. */
export async function savePaidTotal(id: number, total: number | null): Result {
  await requireAdmin();
  if (total !== null && (!Number.isInteger(total) || total < 0 || total > MAX_PAID)) {
    return "Enter a whole number of dollars, up to $10,000.";
  }
  if (!Number.isInteger(id) || !setPaidTotal(id, total)) {
    return "You can change this once a confirmed appointment has started.";
  }
  revalidatePath("/admin");
  return null;
}

/**
 * She pressed Text on someone due for a rebook, or undid it. The page isn't
 * refreshed, so the list doesn't reorder under her finger.
 */
export async function markRebookTexted(id: number, texted: boolean): Result {
  await requireAdmin();
  if (!Number.isInteger(id) || !setRebookTexted(id, texted === true)) {
    return "That couldn't be saved. Refresh the page and try again.";
  }
  return null;
}

/* ── Services ──────────────────────────────────────────── */

export async function saveService(
  slug: string,
  next: { price: number; durationMinutes: number; hidden: boolean },
): Result {
  await requireAdmin();
  const { price, durationMinutes, hidden } = next;
  if (!Number.isInteger(price) || price < 1 || price > 5000) {
    return "Enter the price as a whole number of dollars.";
  }
  if (
    !Number.isInteger(durationMinutes) ||
    durationMinutes < 5 ||
    durationMinutes > 480 ||
    durationMinutes % 5 !== 0
  ) {
    return "Enter the length in steps of 5 minutes, up to 8 hours.";
  }
  const error = changeService(String(slug), {
    price,
    durationMinutes,
    hidden: hidden === true,
  });
  if (!error) refreshSite();
  return error;
}

/* ── Profile ───────────────────────────────────────────── */

export async function saveProfileDetails(input: {
  phone: string;
  email: string;
  payTo: string;
  instagram: string;
  bio: string;
}): Result {
  await requireAdmin();

  const digits = String(input.phone).replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");
  if (digits && digits.length !== 10) {
    return "Enter a 10-digit phone number, or leave it empty to take it off the website.";
  }
  const email = String(input.email).trim();
  if (!EMAIL_RE.test(email) || email.length > 200) return "Enter your email address.";
  const payTo = String(input.payTo).trim();
  if (!EMAIL_RE.test(payTo) || payTo.length > 200) {
    return "Enter the email that e-transfers go to.";
  }
  // "@name" or a pasted link both work.
  const instagram = String(input.instagram)
    .trim()
    .replace(/^(https?:\/\/)?(www\.)?instagram\.com\//i, "")
    .replace(/^@/, "")
    .replace(/[/?].*$/, "");
  if (!/^[\w.]{1,30}$/.test(instagram)) return "Enter your Instagram name, like jcbeauty.van.";
  const bio = String(input.bio)
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (bio.length === 0) return "Write a little about yourself.";
  if (bio.join("").length > 4000) return "That's too long for the About page.";

  saveProfile({
    phone: digits
      ? `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`
      : null,
    email,
    payTo,
    instagram,
    bio,
  });
  refreshSite();
  return null;
}

/* ── Photos ────────────────────────────────────────────── */

const MAX_BYTES = 1_400_000;
const BAD_PHOTO = "That photo couldn't be read. Try another.";

/** The bytes of a JPEG sent as a data URL, or null if it isn't one. */
function readJpeg(dataUrl: unknown): Buffer | null {
  const prefix = "data:image/jpeg;base64,";
  if (typeof dataUrl !== "string" || !dataUrl.startsWith(prefix)) return null;
  const jpeg = Buffer.from(dataUrl.slice(prefix.length), "base64");
  const real = jpeg[0] === 0xff && jpeg[1] === 0xd8 && jpeg[2] === 0xff;
  return real && jpeg.length > 100 && jpeg.length <= MAX_BYTES ? jpeg : null;
}

/** Long and random, so a photo that's been taken down can't be guessed. */
const newPhotoId = () => crypto.randomBytes(12).toString("hex");

/** A new About page photo, or null to go back to the original. */
export async function savePortrait(dataUrl: string | null): Result {
  await requireAdmin();
  const old = getProfile().portrait;
  let id: string | null = null;
  if (dataUrl !== null) {
    const jpeg = readJpeg(dataUrl);
    if (!jpeg) return BAD_PHOTO;
    id = newPhotoId();
    savePhoto(id, jpeg, null);
  }
  saveProfile({ portrait: id });
  if (old) deletePhoto(old);
  refreshSite();
  return null;
}

type Shot = { full: string; small: string };

export async function addGalleryPhoto(input: {
  after: Shot;
  before: Shot | null;
  service: string;
  caption: string;
}): Result {
  await requireAdmin();
  const service = findService(String(input.service));
  if (!service) return "Pick the service it shows.";
  const caption = String(input.caption).trim() || service.name;
  if (caption.length > 60) return "Keep the name under 60 characters.";
  const after = readJpeg(input.after?.full);
  const afterSmall = readJpeg(input.after?.small);
  const before = input.before ? readJpeg(input.before.full) : null;
  if (!after || !afterSmall || (input.before && !before)) return BAD_PHOTO;

  const afterId = newPhotoId();
  const beforeId = before ? newPhotoId() : null;
  db.transaction(() => {
    savePhoto(afterId, after, afterSmall);
    if (before && beforeId) savePhoto(beforeId, before, null);
    addGalleryItem({ caption, service: service.slug, afterId, beforeId });
  })();
  refreshSite();
  return null;
}

export async function movePhotoFirst(key: string): Promise<void> {
  await requireAdmin();
  showPhotoFirst(String(key));
  refreshSite();
}

export async function removePhoto(key: string, gone: boolean): Promise<void> {
  await requireAdmin();
  setPhotoRemoved(String(key), gone === true);
  refreshSite();
}

export async function deletePhotoForGood(key: string): Promise<void> {
  await requireAdmin();
  deleteGalleryItem(String(key));
  refreshSite();
}

/* ── Message wording ───────────────────────────────────── */

/** Null puts the original words back. */
export async function saveMessageWording(kind: MessageKind, wording: Wording | null): Result {
  await requireAdmin();
  const message = MESSAGES.find((m) => m.kind === kind);
  if (!message) return "That message wasn't found.";
  if (wording) {
    // One line: a subject can't hold a line break.
    const subject = String(wording.subject).replace(/\s+/g, " ").trim();
    const body = String(wording.body).trim();
    if (!subject) return "Add a subject.";
    if (!body) return "Write the message.";
    if (subject.length > 150) return "Keep the subject under 150 characters.";
    if (body.length > 1000) return "Keep the message under 1,000 characters.";
    const unknown = unknownFill(subject, message.fills) ?? unknownFill(body, message.fills);
    if (unknown) return `${unknown} isn't something that can be filled in. Use the buttons to add one.`;
    const same = subject === message.original.subject && body === message.original.body;
    saveWording(kind, same ? null : { subject, body });
  } else {
    saveWording(kind, null);
  }
  revalidatePath("/admin");
  return null;
}
