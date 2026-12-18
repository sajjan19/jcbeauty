import "server-only";

import crypto from "node:crypto";

/**
 * The "Yes, I'll be there" link in a reminder email: the booking reference
 * plus a signature, so only the person the email went to can confirm, and
 * nobody can confirm other bookings by guessing references.
 */

const SITE = "https://jcbeautylounge.ca";

function signature(reference: string): string {
  const secret = process.env.ADMIN_SECRET ?? "";
  return crypto
    .createHmac("sha256", `visit:${secret}`)
    .update(reference)
    .digest("hex")
    .slice(0, 20);
}

export function visitUrl(reference: string): string {
  return `${SITE}/visit/${encodeURIComponent(reference)}?s=${signature(reference)}`;
}

export function isValidVisitSignature(reference: string, given: string): boolean {
  if (!process.env.ADMIN_SECRET) return false;
  const expected = Buffer.from(signature(reference));
  const actual = Buffer.from(given);
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}
