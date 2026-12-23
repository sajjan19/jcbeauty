import "server-only";

import {
  about as baseAbout,
  business as baseBusiness,
  deposit,
  gallery as baseGallery,
  services as baseServices,
  type GalleryItem,
  type Service,
} from "./content";
import { db } from "./db";
import { readSetting, writeSetting } from "./settings";

/**
 * What the website shows, with the changes Japman has made in the admin on
 * top of lib/content.ts. Server code should read services, contact details,
 * the About page and the gallery from here, and pass them to client
 * components as props.
 *
 * Only what differs from content.ts is saved.
 */

/* ── Services ──────────────────────────────────────────── */

export type SiteService = Service & {
  /** Not on the website or open to online booking; she can still book it. */
  hidden: boolean;
};

type ServiceChange = { price?: number; durationMinutes?: number; hidden?: boolean };

const SERVICES = "services";

/** Every service, hidden ones too. For the admin and existing bookings. */
export function allServices(): SiteService[] {
  const saved = readSetting<Record<string, ServiceChange>>(SERVICES) ?? {};
  return baseServices.map((s) => ({ ...s, hidden: false, ...saved[s.slug] }));
}

/** The services clients can see and book. */
export function offeredServices(): SiteService[] {
  return allServices().filter((s) => !s.hidden);
}

export function findService(slug: string): SiteService | undefined {
  return allServices().find((s) => s.slug === slug);
}

/** Saves one service. Returns what's wrong, or null once it's saved. */
export function changeService(
  slug: string,
  next: { price: number; durationMinutes: number; hidden: boolean },
): string | null {
  const base = baseServices.find((s) => s.slug === slug);
  if (!base) return "That service wasn't found.";
  if (next.hidden && !offeredServices().some((s) => s.slug !== slug)) {
    return "This is the only service on the website, so it can't be hidden.";
  }
  const saved = readSetting<Record<string, ServiceChange>>(SERVICES) ?? {};
  const change: ServiceChange = {};
  if (next.price !== base.price) change.price = next.price;
  if (next.durationMinutes !== base.durationMinutes) {
    change.durationMinutes = next.durationMinutes;
  }
  if (next.hidden) change.hidden = true;
  writeSetting(SERVICES, { ...saved, [slug]: change });
  return null;
}

/* ── Profile ───────────────────────────────────────────── */

export type Profile = {
  phone: string | null;
  email: string;
  /** Where deposits and payments are sent; kept apart from her email. */
  payTo: string;
  instagram: string;
  /** The About page, a paragraph each. */
  bio: string[];
  /** An uploaded portrait's id, or null for the original. */
  portrait: string | null;
};

const PROFILE = "profile";

const baseProfile = (): Profile => ({
  phone: baseBusiness.phone,
  email: baseBusiness.email,
  payTo: deposit.etransferEmail,
  instagram: baseBusiness.instagram,
  bio: baseAbout.paragraphs,
  portrait: null,
});

export function getProfile(): Profile {
  return { ...baseProfile(), ...readSetting<Partial<Profile>>(PROFILE) };
}

export function saveProfile(change: Partial<Profile>): void {
  const base = baseProfile();
  const next = { ...getProfile(), ...change };
  const differs = Object.entries(next).filter(
    ([key, value]) =>
      JSON.stringify(value) !== JSON.stringify(base[key as keyof Profile]),
  );
  writeSetting(PROFILE, Object.fromEntries(differs));
}

/** `business` from content.ts with her current contact details. */
export function getBusiness() {
  const { phone, email, payTo, instagram } = getProfile();
  return {
    ...baseBusiness,
    phone,
    email,
    payTo,
    instagram,
    instagramUrl: `https://www.instagram.com/${instagram}/`,
  };
}

/** `about` from content.ts with her current words and portrait. */
export function getAbout() {
  const { bio, portrait } = getProfile();
  return {
    ...baseAbout,
    paragraphs: bio,
    portrait: portrait ? photoSrc(portrait) : baseAbout.portrait,
  };
}

/* ── Uploaded photos ───────────────────────────────────── */

const photoSrc = (id: string, small = false) =>
  `/photos/${id}${small ? "-s" : ""}.jpg`;

export function savePhoto(id: string, data: Buffer, small: Buffer | null): void {
  db.prepare(
    `INSERT INTO site_photos (id, data, small, created_at) VALUES (?, ?, ?, ?)`,
  ).run(id, data, small, Date.now());
}

export function deletePhoto(id: string): void {
  db.prepare(`DELETE FROM site_photos WHERE id = ?`).run(id);
}

export function readPhoto(id: string, small: boolean): Buffer | null {
  const row = db
    .prepare(`SELECT data, small FROM site_photos WHERE id = ?`)
    .get(id) as { data: Buffer; small: Buffer | null } | undefined;
  return row ? ((small && row.small) || row.data) : null;
}

/** Whether a photo is on the website now, rather than taken down. */
export function isPhotoPublic(id: string): boolean {
  return (
    getProfile().portrait === id ||
    getGallery().some(
      (g) => g.pair?.before.src === photoSrc(id) || g.src === photoSrc(id, true),
    )
  );
}

/* ── Gallery ───────────────────────────────────────────── */

/** A gallery photo with what the admin needs to manage it. */
export type ManagedPhoto = {
  key: string;
  item: GalleryItem;
  /** Added in the admin, so it can be deleted for good. */
  uploaded: boolean;
  removed: boolean;
};

type GalleryState = { order: string[]; removed: string[] };
type GalleryRow = {
  id: number;
  caption: string;
  service_slug: string;
  after_id: string;
  before_id: string | null;
};

const GALLERY = "gallery";

const galleryState = (): GalleryState => ({
  order: [],
  removed: [],
  ...readSetting<Partial<GalleryState>>(GALLERY),
});

function fromRow(row: GalleryRow): ManagedPhoto[] {
  const service = baseServices.find((s) => s.slug === row.service_slug);
  if (!service) return [];
  const alt = `A client after a ${row.caption} appointment`;
  return [
    {
      key: `u${row.id}`,
      uploaded: true,
      removed: false,
      item: {
        src: photoSrc(row.after_id, true),
        alt,
        caption: row.caption,
        category: service.category,
        service: service.slug,
        pair: row.before_id
          ? {
              aspect: 4 / 3,
              before: {
                src: photoSrc(row.before_id),
                alt: `The same client before the ${row.caption} appointment`,
              },
              after: { src: photoSrc(row.after_id), alt },
            }
          : undefined,
      },
    },
  ];
}

/** Every gallery photo in order, removed ones too. New ones come first. */
export function managedGallery(): ManagedPhoto[] {
  const { order, removed } = galleryState();
  const rows = db
    .prepare(`SELECT * FROM gallery_items ORDER BY id DESC`)
    .all() as GalleryRow[];
  const all: ManagedPhoto[] = [
    ...rows.flatMap(fromRow),
    ...baseGallery.map((item) => ({
      key: item.src,
      item,
      uploaded: false,
      removed: false,
    })),
  ];
  const place = (p: ManagedPhoto) => {
    const at = order.indexOf(p.key);
    if (at >= 0) return at;
    return p.uploaded ? -1 : order.length;
  };
  return all
    .map((p) => ({ ...p, removed: removed.includes(p.key) }))
    .sort((a, b) => place(a) - place(b));
}

export function getGallery(): GalleryItem[] {
  return managedGallery()
    .filter((p) => !p.removed)
    .map((p) => p.item);
}

export function addGalleryItem(input: {
  caption: string;
  service: string;
  afterId: string;
  beforeId: string | null;
}): void {
  db.prepare(
    `INSERT INTO gallery_items (caption, service_slug, after_id, before_id, created_at)
     VALUES (?, ?, ?, ?, ?)`,
  ).run(input.caption, input.service, input.afterId, input.beforeId, Date.now());
}

/** Moves a photo to the front, where the homepage picks its four from. */
export function showPhotoFirst(key: string): void {
  const keys = managedGallery().map((p) => p.key);
  if (!keys.includes(key)) return;
  writeSetting(GALLERY, {
    ...galleryState(),
    order: [key, ...keys.filter((k) => k !== key)],
  });
}

/** Takes a photo off the website, or puts it back. */
export function setPhotoRemoved(key: string, gone: boolean): void {
  if (!managedGallery().some((p) => p.key === key)) return;
  const state = galleryState();
  const removed = state.removed.filter((k) => k !== key);
  if (gone) removed.push(key);
  writeSetting(GALLERY, { ...state, removed });
}

/** Deletes an uploaded photo and its files. It can't be brought back. */
export function deleteGalleryItem(key: string): void {
  const id = Number(key.slice(1));
  if (!key.startsWith("u") || !Number.isInteger(id)) return;
  db.transaction(() => {
    const row = db.prepare(`SELECT * FROM gallery_items WHERE id = ?`).get(id) as
      | GalleryRow
      | undefined;
    if (!row) return;
    db.prepare(`DELETE FROM gallery_items WHERE id = ?`).run(id);
    deletePhoto(row.after_id);
    if (row.before_id) deletePhoto(row.before_id);
    const state = galleryState();
    writeSetting(GALLERY, {
      order: state.order.filter((k) => k !== key),
      removed: state.removed.filter((k) => k !== key),
    });
  })();
}
