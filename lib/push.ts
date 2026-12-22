import "server-only";

import webpush from "web-push";
import { db } from "./db";

/*
 * Notifications on clients' phones, through the home-screen app.
 *
 * A phone that says yes hands us a "subscription": an address at Apple's
 * (or Google's, or Mozilla's) push service plus two keys. To notify that
 * phone we post an encrypted message to that address, signed with our own
 * key pair, which proves the message came from this site.
 *
 * Settings (Railway → Variables), made once with `npx web-push generate-vapid-keys`:
 *   VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY
 *   VAPID_SUBJECT   optional, defaults to https://jcbeautylounge.ca
 *
 * Without them nothing is sent; in development the message is printed to
 * the server log instead.
 */

export type PushMessage = {
  title: string;
  body: string;
  /** Page to open when it's tapped. */
  url?: string;
  /** A newer notification with the same tag replaces the older one. */
  tag?: string;
};

export type PushSubscriptionJson = {
  endpoint: string;
  keys: { p256dh: string; auth: string };
};

type Row = { endpoint: string; email: string; p256dh: string; auth: string };

/** Each person's phones, iPads and computers; the oldest go past this. */
const MAX_PER_CLIENT = 6;

/** Only real push services: never post to an address a visitor made up. */
const PUSH_HOSTS = [
  /^web\.push\.apple\.com$/,
  /^fcm\.googleapis\.com$/,
  /^updates\.push\.services\.mozilla\.com$/,
  /^[a-z0-9-]+\.notify\.windows\.com$/,
];

export function pushPublicKey(): string {
  return process.env.VAPID_PUBLIC_KEY?.trim() ?? "";
}

export function pushConfigured(): boolean {
  return Boolean(pushPublicKey() && process.env.VAPID_PRIVATE_KEY?.trim());
}

let configured = false;
function setUp() {
  if (configured) return;
  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT?.trim() || "https://jcbeautylounge.ca",
    pushPublicKey(),
    process.env.VAPID_PRIVATE_KEY!.trim(),
  );
  configured = true;
}

/** Checks what a phone sent before it's saved. */
export function validSubscription(value: unknown): PushSubscriptionJson | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Partial<PushSubscriptionJson>;
  if (typeof v.endpoint !== "string" || v.endpoint.length > 1000) return null;
  const p256dh = v.keys?.p256dh;
  const auth = v.keys?.auth;
  if (typeof p256dh !== "string" || typeof auth !== "string") return null;
  if (p256dh.length > 200 || auth.length > 100) return null;
  let url: URL;
  try {
    url = new URL(v.endpoint);
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  if (!PUSH_HOSTS.some((re) => re.test(url.hostname))) return null;
  return { endpoint: v.endpoint, keys: { p256dh, auth } };
}

export function savePushSubscription(email: string, sub: PushSubscriptionJson): void {
  db.prepare(
    `INSERT INTO push_subscriptions (endpoint, email, p256dh, auth, created_at)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT (endpoint) DO UPDATE SET
       email = excluded.email, p256dh = excluded.p256dh, auth = excluded.auth`,
  ).run(sub.endpoint, email, sub.keys.p256dh, sub.keys.auth, Date.now());

  // Keep the newest few per person.
  db.prepare(
    `DELETE FROM push_subscriptions WHERE email = ? AND endpoint NOT IN (
       SELECT endpoint FROM push_subscriptions WHERE email = ?
       ORDER BY created_at DESC LIMIT ?)`,
  ).run(email, email, MAX_PER_CLIENT);
}

/** Removes a phone, but only from the person it belongs to. */
export function removePushSubscription(email: string, endpoint: string): void {
  db.prepare(`DELETE FROM push_subscriptions WHERE email = ? AND endpoint = ?`).run(
    email,
    endpoint,
  );
}

export function hasPushSubscription(email: string): boolean {
  return Boolean(
    db.prepare(`SELECT 1 FROM push_subscriptions WHERE email = ? LIMIT 1`).get(email),
  );
}

/** How many clients would get a notification sent to everyone. */
export function pushClientCount(): number {
  const row = db
    .prepare(`SELECT COUNT(DISTINCT email) AS n FROM push_subscriptions`)
    .get() as { n: number };
  return row.n;
}

/** Sends to one client's phones. Returns how many it reached. */
export async function sendPushTo(email: string, message: PushMessage): Promise<number> {
  const rows = db
    .prepare(`SELECT * FROM push_subscriptions WHERE email = ?`)
    .all(email.trim().toLowerCase()) as Row[];
  return deliver(rows, message);
}

/** Sends to every client who has notifications on. */
export async function sendPushToAll(message: PushMessage): Promise<number> {
  const rows = db.prepare(`SELECT * FROM push_subscriptions`).all() as Row[];
  return deliver(rows, message);
}

async function deliver(rows: Row[], message: PushMessage): Promise<number> {
  if (rows.length === 0) return 0;

  if (!pushConfigured()) {
    if (process.env.NODE_ENV !== "production") {
      console.log(
        `\n── Notification (not sent: VAPID keys not set) ──\nTo: ${rows.length} phone(s)\n${message.title}\n${message.body}\n→ ${message.url ?? "/account"}\n`,
      );
    }
    return 0;
  }
  setUp();

  const payload = JSON.stringify(message);
  let reached = 0;
  await Promise.all(
    rows.map(async (row) => {
      try {
        await webpush.sendNotification(
          { endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } },
          payload,
          { TTL: 60 * 60 * 24, urgency: "normal" },
        );
        reached++;
      } catch (err) {
        const status = (err as { statusCode?: number }).statusCode;
        // Gone: they turned notifications off or removed the app.
        if (status === 404 || status === 410) {
          db.prepare(`DELETE FROM push_subscriptions WHERE endpoint = ?`).run(row.endpoint);
        } else {
          console.error("Notification not sent:", status ?? err);
        }
      }
    }),
  );
  return reached;
}
