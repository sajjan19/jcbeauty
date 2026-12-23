import "server-only";

import crypto from "node:crypto";
import { cookies } from "next/headers";
import { db } from "./db";
import { business } from "./content";
import { escapeHtml, sendEmail } from "./email";
import { findClientByContact } from "./bookings";
import { sendSms, toE164 } from "./sms";

/**
 * Client sign-in: no passwords. A client types their email or phone
 * number, gets a 6-digit code (by email or by text), types it back, and
 * stays signed in on that device.
 *
 * - A phone number only gets a text if it's on file with an email, since
 *   an account is their email. Otherwise nothing is sent, but the page
 *   says the same either way, so it never gives away who's a client.
 * - At most 60 texts an hour across the whole site, so the form can't be
 *   used to run up her Twilio bill.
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

const MAX_TEXTS_PER_HOUR = 60;

/** True when what they typed is a phone number rather than an email. */
export function looksLikePhone(value: string): boolean {
  return !value.includes("@") && toE164(value) !== null;
}

/**
 * Where codes for what they typed are filed: the email itself, or
 * "tel:+16045550123" for a phone number.
 */
function codeKey(identifier: string): string {
  return looksLikePhone(identifier)
    ? `tel:${toE164(identifier)}`
    : normaliseEmail(identifier);
}

export async function requestLoginCode(
  identifier: string,
): Promise<{ ok: true; via: "email" | "text" } | { ok: false; error: string }> {
  const byText = looksLikePhone(identifier);
  const key = codeKey(identifier);
  const now = Date.now();

  const recent = db
    .prepare(
      `SELECT COUNT(*) AS n FROM login_codes WHERE email = ? AND created_at > ?`,
    )
    .get(key, now - 3_600_000) as { n: number };
  if (recent.n >= MAX_CODES_PER_HOUR) {
    return {
      ok: false,
      error: "Too many codes requested. Please try again in an hour.",
    };
  }

  // A number not on file gets nothing, and is told the same as one that is.
  let account: string | null = null;
  if (byText) {
    const client = findClientByContact(identifier);
    account = client?.email ? normaliseEmail(client.email) : null;
    if (!account) return { ok: true, via: "text" };

    const texts = db
      .prepare(
        `SELECT COUNT(*) AS n FROM login_codes WHERE email LIKE 'tel:%' AND created_at > ?`,
      )
      .get(now - 3_600_000) as { n: number };
    if (texts.n >= MAX_TEXTS_PER_HOUR) {
      return {
        ok: false,
        error: "Texts are busy right now. Please use your email instead.",
      };
    }
  }

  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
  db.prepare(
    `INSERT INTO login_codes (email, code_hash, expires_at, created_at)
     VALUES (?, ?, ?, ?)`,
  ).run(key, hash(`${key}:${code}`), now + CODE_MINUTES * 60_000, now);

  if (byText) {
    const sent = await sendSms(
      identifier,
      `Your ${business.name} code is ${code}. It works for ${CODE_MINUTES} minutes.\n\n` +
        // Lets a phone offer the code above the keyboard on this site.
        `@jcbeautylounge.ca #${code}`,
    );
    return sent.ok
      ? { ok: true, via: "text" }
      : { ok: false, error: "The text couldn't be sent. Please use your email instead." };
  }

  const email = key;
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
    ? { ok: true, via: "email" }
    : { ok: false, error: "The code couldn't be sent. Please try again later." };
}

type Checked = { ok: true; email: string } | { ok: false; error: string };

/**
 * Checks a code and uses it up, without signing anyone in. Says which
 * account (email) it's for, since a phone number stands for the email it's
 * on file with.
 */
export function checkLoginCode(identifier: string, rawCode: string): Checked {
  const key = codeKey(identifier);
  const code = rawCode.replace(/\D/g, "");
  const now = Date.now();

  const row = db
    .prepare(
      `SELECT * FROM login_codes
       WHERE email = ? AND used = 0 AND expires_at > ?
       ORDER BY created_at DESC LIMIT 1`,
    )
    .get(key, now) as
    | { id: number; code_hash: string; attempts: number }
    | undefined;

  if (!row || row.attempts >= MAX_ATTEMPTS) {
    return {
      ok: false,
      error: "That code has expired. Please ask for a new one.",
    };
  }

  const expected = Buffer.from(row.code_hash);
  const given = Buffer.from(hash(`${key}:${code}`));
  if (!crypto.timingSafeEqual(expected, given)) {
    db.prepare(`UPDATE login_codes SET attempts = attempts + 1 WHERE id = ?`).run(
      row.id,
    );
    return { ok: false, error: "That code isn't right. Please check it." };
  }

  // A phone number signs in to the email it's on file with, looked up again
  // now in case it changed in the last few minutes.
  let email = key;
  if (key.startsWith("tel:")) {
    const client = findClientByContact(identifier);
    if (!client?.email) {
      return { ok: false, error: "That code has expired. Please ask for a new one." };
    }
    email = normaliseEmail(client.email);
  }

  db.prepare(`UPDATE login_codes SET used = 1 WHERE id = ?`).run(row.id);
  return { ok: true, email };
}

/** Checks a code and, if it's right, signs them in on this device. */
export async function verifyLoginCode(
  identifier: string,
  rawCode: string,
): Promise<Checked> {
  const checked = checkLoginCode(identifier, rawCode);
  if (!checked.ok) return checked;
  const { email } = checked;
  const now = Date.now();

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
  return { ok: true, email };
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
