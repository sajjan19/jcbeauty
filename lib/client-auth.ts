import "server-only";

import crypto from "node:crypto";
import { cookies } from "next/headers";
import { db } from "./db";
import { business } from "./content";
import { escapeHtml, sendEmail } from "./email";

/**
 * Client sign-in: no passwords. A client types their email, gets a 6-digit
 * code, types it back, and stays signed in on that device.
 *
 * - Codes last 10 minutes, work once, and lock after 5 wrong guesses.
 * - At most 5 codes per email per hour, so the form can't be used to
 *   flood someone's inbox.
 * - Only hashes of codes and session tokens are stored.
 * - The session cookie lasts 400 days (the most browsers allow) and
 *   proxy.ts renews it on every visit, so a regular never gets signed out.
 */

export const CLIENT_COOKIE = "jc_client";
/** The longest a browser will keep a cookie. */
export const CLIENT_COOKIE_MAX_AGE = 400 * 86_400;

const CODE_MINUTES = 10;
const MAX_ATTEMPTS = 5;
const MAX_CODES_PER_HOUR = 5;

const hash = (value: string) =>
  crypto.createHash("sha256").update(value).digest("hex");

export const normaliseEmail = (email: string) => email.trim().toLowerCase();

export async function requestLoginCode(
  rawEmail: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const email = normaliseEmail(rawEmail);
  const now = Date.now();

  const recent = db
    .prepare(
      `SELECT COUNT(*) AS n FROM login_codes WHERE email = ? AND created_at > ?`,
    )
    .get(email, now - 3_600_000) as { n: number };
  if (recent.n >= MAX_CODES_PER_HOUR) {
    return {
      ok: false,
      error: "Too many codes requested. Please try again in an hour.",
    };
  }

  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
  db.prepare(
    `INSERT INTO login_codes (email, code_hash, expires_at, created_at)
     VALUES (?, ?, ?, ?)`,
  ).run(email, hash(`${email}:${code}`), now + CODE_MINUTES * 60_000, now);

  const sent = await sendEmail({
    to: email,
    subject: `Your ${business.name} sign-in code: ${code}`,
    text:
      `Your sign-in code is ${code}\n\n` +
      `It works for ${CODE_MINUTES} minutes. If you didn't ask for it, ` +
      `you can ignore this email.\n\n${business.name}`,
    html:
      `<div style="font-family:Helvetica,Arial,sans-serif;color:#1a1814;line-height:1.5">` +
      `<p>Your sign-in code is</p>` +
      `<p style="font-size:32px;letter-spacing:6px;margin:8px 0 16px"><strong>${code}</strong></p>` +
      `<p style="color:#6b645b">It works for ${CODE_MINUTES} minutes. If you didn't ask for it, you can ignore this email.</p>` +
      `<p>${escapeHtml(business.name)}</p></div>`,
  });
  return sent.ok
    ? { ok: true }
    : { ok: false, error: "The code couldn't be sent. Please try again later." };
}

export async function verifyLoginCode(
  rawEmail: string,
  rawCode: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const email = normaliseEmail(rawEmail);
  const code = rawCode.replace(/\D/g, "");
  const now = Date.now();

  const row = db
    .prepare(
      `SELECT * FROM login_codes
       WHERE email = ? AND used = 0 AND expires_at > ?
       ORDER BY created_at DESC LIMIT 1`,
    )
    .get(email, now) as
    | { id: number; code_hash: string; attempts: number }
    | undefined;

  if (!row || row.attempts >= MAX_ATTEMPTS) {
    return {
      ok: false,
      error: "That code has expired. Please ask for a new one.",
    };
  }

  const expected = Buffer.from(row.code_hash);
  const given = Buffer.from(hash(`${email}:${code}`));
  if (!crypto.timingSafeEqual(expected, given)) {
    db.prepare(`UPDATE login_codes SET attempts = attempts + 1 WHERE id = ?`).run(
      row.id,
    );
    return { ok: false, error: "That code isn't right. Please check it." };
  }

  db.prepare(`UPDATE login_codes SET used = 1 WHERE id = ?`).run(row.id);

  const token = crypto.randomBytes(32).toString("base64url");
  db.prepare(
    `INSERT INTO client_sessions (token_hash, email, created_at, last_seen)
     VALUES (?, ?, ?, ?)`,
  ).run(hash(token), email, now, now);

  const store = await cookies();
  store.set(CLIENT_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: CLIENT_COOKIE_MAX_AGE,
  });
  return { ok: true };
}

/** The signed-in client's email, or null. */
export async function getClientEmail(): Promise<string | null> {
  const store = await cookies();
  const token = store.get(CLIENT_COOKIE)?.value;
  if (!token) return null;

  const row = db
    .prepare(`SELECT email, last_seen FROM client_sessions WHERE token_hash = ?`)
    .get(hash(token)) as { email: string; last_seen: number } | undefined;
  if (!row) return null;

  // Noted at most daily, to show her which sessions are still in use.
  if (Date.now() - row.last_seen > 86_400_000) {
    db.prepare(
      `UPDATE client_sessions SET last_seen = ? WHERE token_hash = ?`,
    ).run(Date.now(), hash(token));
  }
  return row.email;
}

export async function signOutClient(): Promise<void> {
  const store = await cookies();
  const token = store.get(CLIENT_COOKIE)?.value;
  if (token) {
    db.prepare(`DELETE FROM client_sessions WHERE token_hash = ?`).run(
      hash(token),
    );
  }
  store.delete(CLIENT_COOKIE);
}
