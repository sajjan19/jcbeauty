import "server-only";

import crypto from "node:crypto";
import { headers } from "next/headers";
import { db } from "./db";

/**
 * Slows down anyone guessing the admin password.
 *
 * - 5 wrong passwords from one connection and it waits 15 minutes.
 * - 50 wrong in an hour from everywhere together and all sign-ins wait, in
 *   case the guesses are spread over many connections.
 *
 * Only signing in waits. A phone or Mac already signed in isn't affected.
 * Connections are kept as a keyed hash, for an hour.
 */

const MINUTE = 60_000;
const PER_CONNECTION = { misses: 5, window: 15 * MINUTE };
const EVERYONE = { misses: 50, window: 60 * MINUTE };

/** Who is asking, as a keyed hash. Railway sets x-real-ip itself. */
export async function connectionKey(): Promise<string> {
  const ip = (await headers()).get("x-real-ip")?.trim() || "unknown";
  return crypto
    .createHmac("sha256", process.env.ADMIN_SECRET ?? "")
    .update(`login:${network(ip)}`)
    .digest("hex");
}

/**
 * One home or phone gets a whole block of IPv6 addresses (the first four
 * groups), so the block counts as one connection.
 */
function network(ip: string): string {
  if (!ip.includes(":") || ip.includes(".")) return ip;
  const [start, end] = ip.toLowerCase().split("::");
  const head = start ? start.split(":") : [];
  const tail = end ? end.split(":") : [];
  const gap = end === undefined ? 0 : 8 - head.length - tail.length;
  return [...head, ...Array(Math.max(0, gap)).fill("0"), ...tail]
    .slice(0, 4)
    .map((group) => group.replace(/^0+(?=.)/, ""))
    .join(":");
}

/** Minutes until this connection may try again, or 0 if it can now. */
export function minutesToWait(key: string): number {
  const now = Date.now();
  // The oldest of the last few misses: once it's out of the window, there's
  // room for another try.
  const mine = db
    .prepare(
      `SELECT at FROM admin_login_misses WHERE connection = ? AND at > ?
       ORDER BY at DESC LIMIT 1 OFFSET ?`,
    )
    .get(key, now - PER_CONNECTION.window, PER_CONNECTION.misses - 1) as
    | { at: number }
    | undefined;
  const all = db
    .prepare(
      `SELECT at FROM admin_login_misses WHERE at > ?
       ORDER BY at DESC LIMIT 1 OFFSET ?`,
    )
    .get(now - EVERYONE.window, EVERYONE.misses - 1) as
    | { at: number }
    | undefined;

  const until = Math.max(
    mine ? mine.at + PER_CONNECTION.window : 0,
    all ? all.at + EVERYONE.window : 0,
  );
  return until > now ? Math.ceil((until - now) / MINUTE) : 0;
}

export function recordMiss(key: string): void {
  const now = Date.now();
  db.prepare(`DELETE FROM admin_login_misses WHERE at <= ?`).run(
    now - EVERYONE.window,
  );
  db.prepare(`INSERT INTO admin_login_misses (connection, at) VALUES (?, ?)`).run(
    key,
    now,
  );
}

/** The right password clears this connection's earlier slips. */
export function clearMisses(key: string): void {
  db.prepare(`DELETE FROM admin_login_misses WHERE connection = ?`).run(key);
}
