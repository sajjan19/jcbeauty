"use server";

import { sendBookingEmail } from "@/lib/booking-emails";
import {
  createBooking,
  findClientByContact,
  getAvailableSlots,
  getMonthAvailability,
  resolveServices,
} from "@/lib/bookings";
import { intakeStatusFor } from "@/lib/intake-store";
import {
  getClientEmail,
  looksLikePhone,
  requestLoginCode,
  signOutClient,
  verifyLoginCode,
} from "@/lib/client-auth";
import { rewardsFor } from "@/lib/loyalty";
import type { Reward } from "@/lib/offer-math";
import { referralAmount, senderOf } from "@/lib/referrals";
import { cookies } from "next/headers";

/**
 * Read-side helpers the booking client calls as the user moves through the
 * steps. These are public on purpose — they only ever expose whether a slot
 * is free, never who booked it.
 */

export async function fetchMonthAvailability(
  serviceSlugs: string[],
  year: number,
  month: number,
): Promise<Record<string, boolean>> {
  if (!Array.isArray(serviceSlugs)) return {};
  if (resolveServices(serviceSlugs.map(String)).length === 0) return {};
  if (!Number.isInteger(year) || year < 2000 || year > 2100) return {};
  if (!Number.isInteger(month) || month < 1 || month > 12) return {};
  return getMonthAvailability(serviceSlugs.map(String), year, month);
}

/* ── Returning clients ───────────────────────────────────── */

/*
 * A returning client proves the email is theirs with a code sent to it, and
 * only then sees what's on file. Nothing about a client is ever shown for an
 * email or phone number that someone merely typed.
 *
 * A code is sent whether or not the email is on file, so the page never
 * reveals who is a client. Verifying signs them in, the same as on the
 * Account page, so their next booking skips this step.
 */

export type VerifiedClient = {
  name: string;
  email: string;
  phone: string;
  /** Money off that's waiting for them: the loyalty reward, thank-yous. */
  rewards: Reward[];
};

/** Email or mobile number; the code goes by email or by text to match. */
export async function sendReturningCode(
  rawIdentifier: string,
): Promise<{ ok: true; via: "email" | "text" } | { ok: false; error: string }> {
  const value = typeof rawIdentifier === "string" ? rawIdentifier.trim() : "";
  if (!looksLikePhone(value) && (!EMAIL_RE.test(value) || value.length > 200)) {
    return { ok: false, error: "Please enter your email or a 10-digit mobile number." };
  }
  return requestLoginCode(value);
}

export async function verifyReturningCode(
  rawEmail: string,
  code: string,
): Promise<{ ok: true; client: VerifiedClient } | { ok: false; error: string }> {
  if (typeof rawEmail !== "string" || typeof code !== "string") {
    return { ok: false, error: "That code isn't right. Please check it." };
  }
  const result = await verifyLoginCode(rawEmail.trim(), code);
  if (!result.ok) return result;

  // A phone number signs them in to the email it's on file with.
  const email = result.email;
  const client = findClientByContact(email);
  return {
    ok: true,
    client: {
      name: client?.name ?? "",
      email: client?.email || email,
      phone: client?.phone ?? "",
      rewards: rewardsFor(email),
    },
  };
}

/** "Not you?": signs this browser out, back to an empty form. */
export async function forgetReturningClient(): Promise<void> {
  await signOutClient();
}

export async function fetchSlots(
  serviceSlugs: string[],
  date: string,
): Promise<string[]> {
  if (!Array.isArray(serviceSlugs)) return [];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return [];
  return getAvailableSlots(serviceSlugs.map(String), date);
}

/* ── Submission ────────────────────────────────────────── */

export type BookingFormState = {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: Record<string, string>;
  reference?: string;
  /**
   * The services in this visit that still need a signed form, each with
   * why, so the confirmation can say something that makes sense.
   */
  intakes?: { slug: string; reason: "never" | "expired" | "changed" }[];
  /** The "Booking as" card couldn't be used: show the fields instead. */
  needsDetails?: boolean;
  /** Dollars off the whole visit, and what for, as actually booked. */
  off?: number;
  offNotes?: string[];
  /** Came through a friend's link: what that takes off a first visit. */
  friendAmount?: number;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function submitBooking(
  _prev: BookingFormState,
  formData: FormData,
): Promise<BookingFormState> {
  const serviceSlugs = formData.getAll("service").map(String).filter(Boolean);
  const date = String(formData.get("date") ?? "");
  const time = String(formData.get("time") ?? "");
  let name = String(formData.get("name") ?? "").trim();
  let email = String(formData.get("email") ?? "").trim();
  let phone = String(formData.get("phone") ?? "").trim();

  // "Booking as" a signed-in client: their details come from the file on
  // the server, never from the page.
  if (formData.get("useAccount") === "on") {
    const signedIn = await getClientEmail();
    const client = signedIn ? findClientByContact(signedIn) : null;
    if (!signedIn || !client?.name || !client.phone) {
      return {
        status: "error",
        message:
          "Please check your details below. Your sign-in may have expired.",
        needsDetails: true,
      };
    }
    name = client.name;
    email = client.email || signedIn;
    phone = client.phone;
  }
  const notes = String(formData.get("notes") ?? "").trim();
  const firstTime = formData.get("firstTime") === "on";
  const agreed = formData.get("agree") === "on";

  const fieldErrors: Record<string, string> = {};

  if (!name) fieldErrors.name = "Please tell me your name.";
  else if (name.length > 100) fieldErrors.name = "That name is too long.";

  if (!email) fieldErrors.email = "An email is needed to confirm your booking.";
  else if (!EMAIL_RE.test(email))
    fieldErrors.email = "That doesn't look like a valid email.";

  if (!phone) fieldErrors.phone = "A phone number is needed for reminders.";
  else if (phone.replace(/\D/g, "").length < 7)
    fieldErrors.phone = "That doesn't look like a full phone number.";

  if (notes.length > 1000)
    fieldErrors.notes = "Please keep notes under 1000 characters.";

  if (!agreed)
    fieldErrors.agree = "Please confirm you've read the booking policies.";

  if (serviceSlugs.length === 0 || !date || !time) {
    return {
      status: "error",
      message: "Something went missing. Please pick your service and time again.",
    };
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      status: "error",
      message: "Please check the highlighted fields.",
      fieldErrors,
    };
  }

  // The database re-checks availability inside a transaction, so a slot taken
  // while this form was open is caught here rather than double-booked.
  const friendCode = String(formData.get("friend") ?? "");
  const signedIn = (await getClientEmail())?.toLowerCase() === email.toLowerCase();
  const result = createBooking({
    serviceSlugs,
    date,
    time,
    name,
    email,
    phone,
    notes,
    firstTime,
    friendCode,
    verified: signedIn,
  });

  if (!result.ok) {
    return { status: "error", message: result.error };
  }

  await sendBookingEmail("received", result.booking);

  /*
   * A form is signed per service, not per client, so a regular booking
   * something new needs one again. Checked after the booking is made rather
   * than before: the appointment is worth holding while they sign, and she
   * can see who still owes her a form.
   *
   * Three ways to end up needing one: never signed, signed too long ago to
   * be relied on, or they've just told us something changed. Only the
   * client can answer that last one, which is why it's a question.
   */
  const changed = formData.get("healthChanged") === "yes";
  type Intake = { slug: string; reason: "never" | "expired" | "changed" };
  const intakes = result.bookings.flatMap((b): Intake[] => {
    if (changed) return [{ slug: b.service_slug, reason: "changed" as const }];
    const status = intakeStatusFor(email, b.service_slug, phone);
    return status.needed ? [{ slug: b.service_slug, reason: status.reason }] : [];
  });

  // Whether the friend's discount applied would tell them if this email has
  // booked before, and it may not be theirs. So the page only says how it
  // works, and the price goes to the email itself.
  const friendAmount = friendCode && senderOf(friendCode) ? referralAmount() : 0;
  if (friendAmount > 0) {
    (await cookies()).delete("jc_friend");
    return { status: "success", reference: result.booking.reference, intakes, friendAmount };
  }

  // The same goes for a reward: only someone signed in is told about it.
  // Offers are for everyone.
  const discounted = result.bookings.filter(
    (b) => b.discount > 0 && (signedIn || b.promo_id !== null),
  );
  return {
    status: "success",
    reference: result.booking.reference,
    intakes,
    off: discounted.reduce((sum, b) => sum + b.discount, 0),
    offNotes: discounted.map((b) =>
      b.discount_note
        ? `${b.discount_note}: $${b.discount} off${result.bookings.length > 1 ? ` ${b.service_name}` : ""}`
        : `Loyalty reward: $${b.discount} off your 6th visit`,
    ),
  };
}
