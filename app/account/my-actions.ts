"use server";

import { revalidatePath } from "next/cache";
import {
  askToChange,
  moveSlots,
  ownUpcomingVisit,
  withdrawRequest,
} from "@/lib/change-requests";
import {
  checkLoginCode,
  getClientEmail,
  normaliseEmail,
  requestLoginCode,
} from "@/lib/client-auth";
import { moveToEmail, saveCare, saveOwnDetails } from "@/lib/client-details";

/*
 * What a signed-in client can do for themselves. Who they are always comes
 * from the session, never from the page.
 */

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^\d{2}:\d{2}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EXPIRED = "Your sign-in has expired. Please sign in again.";

/** What went wrong, or null when it worked. */
type Problem = string | null;

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

/* ── Moving and cancelling ─────────────────────────────────────────── */

/** The days in a month with room to move this visit to. */
export async function moveDays(
  reference: string,
  year: number,
  month: number,
): Promise<Record<string, boolean>> {
  const email = await getClientEmail();
  const visit = email && ownUpcomingVisit(text(reference), email);
  if (!visit) return {};
  if (!Number.isInteger(year) || year < 2000 || year > 2100) return {};
  if (!Number.isInteger(month) || month < 1 || month > 12) return {};
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const result: Record<string, boolean> = {};
  for (let day = 1; day <= days; day++) {
    const date = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    result[date] = moveSlots(visit, date).length > 0;
  }
  return result;
}

export async function moveTimes(reference: string, date: string): Promise<string[]> {
  const email = await getClientEmail();
  const visit = email && ownUpcomingVisit(text(reference), email);
  return visit && DATE_RE.test(text(date)) ? moveSlots(visit, date) : [];
}

/** Sends Japman the request: a new time, or null to cancel. */
export async function sendChangeRequest(
  reference: string,
  to: { date: string; time: string } | null,
  reason: string,
): Promise<Problem> {
  const email = await getClientEmail();
  if (!email) return EXPIRED;
  const why = text(reason);
  if (why.length > 300) return "Please keep the reason under 300 characters.";
  if (to && (!DATE_RE.test(text(to.date)) || !TIME_RE.test(text(to.time)))) {
    return "Please pick a day and time.";
  }
  const result = await askToChange({
    reference: text(reference),
    email,
    to: to && { date: to.date, time: to.time },
    reason: why,
  });
  revalidatePath("/account");
  return result.ok ? null : result.error;
}

export async function withdrawChange(reference: string): Promise<void> {
  const email = await getClientEmail();
  if (email) withdrawRequest(text(reference), email);
  revalidatePath("/account");
}

/* ── Their details ─────────────────────────────────────────────────── */

export async function saveMyDetails(rawName: string, rawPhone: string): Promise<Problem> {
  const email = await getClientEmail();
  if (!email) return EXPIRED;
  const name = text(rawName);
  const phone = text(rawPhone);
  if (!name) return "Please add your name.";
  if (name.length > 100) return "That name is too long.";
  if (phone.replace(/\D/g, "").length < 7 || phone.length > 40) {
    return "That doesn't look like a full phone number.";
  }
  const result = saveOwnDetails(email, name, phone);
  revalidatePath("/account", "layout");
  return result.ok ? null : result.error;
}

export async function saveMyCare(allergies: string, preferences: string): Promise<Problem> {
  const email = await getClientEmail();
  if (!email) return EXPIRED;
  const care = { allergies: text(allergies), preferences: text(preferences) };
  if (care.allergies.length > 500 || care.preferences.length > 500) {
    return "Please keep each one under 500 characters.";
  }
  if (!saveCare(email, care)) return "Please add your name and phone number first.";
  revalidatePath("/account", "layout");
  return null;
}

/** Sends a code to the new address, to prove it's theirs. */
export async function sendNewEmailCode(rawEmail: string): Promise<Problem> {
  const current = await getClientEmail();
  if (!current) return EXPIRED;
  const next = normaliseEmail(text(rawEmail));
  if (!EMAIL_RE.test(next) || next.length > 200) {
    return "That doesn't look like a valid email.";
  }
  if (next === normaliseEmail(current)) return "That's already your email.";
  // Nothing about whether it has an account: that waits for the code.
  const sent = await requestLoginCode(next);
  return sent.ok ? null : sent.error;
}

export async function confirmNewEmail(rawEmail: string, code: string): Promise<Problem> {
  const current = await getClientEmail();
  if (!current) return EXPIRED;
  const next = normaliseEmail(text(rawEmail));
  if (!EMAIL_RE.test(next)) return "That doesn't look like a valid email.";
  const checked = checkLoginCode(next, text(code));
  if (!checked.ok) return checked.error;
  const moved = moveToEmail(current, next);
  revalidatePath("/account", "layout");
  return moved.ok ? null : moved.error;
}
