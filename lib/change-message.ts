import type { Booking } from "./bookings";
import { business } from "./content";
import { formatDateLong, formatDuration, formatTime12 } from "./time";

/** A message telling a client their appointment changed, ready to send. */
export type ChangeMessage = {
  firstName: string;
  /** Empty when there isn't one, so that button is left out. */
  phone: string;
  email: string;
  subject: string;
  body: string;
};

type Details = Pick<
  Booking,
  "date" | "start_minutes" | "duration_minutes" | "price"
>;

/** Whether anything the client would want to know about is different. */
export function clientWouldNotice(before: Details, after: Details): boolean {
  return (
    before.date !== after.date ||
    before.start_minutes !== after.start_minutes ||
    before.duration_minutes !== after.duration_minutes ||
    before.price !== after.price
  );
}

/**
 * The message for an appointment as it stands now, or null when there's no
 * one to tell: it's cancelled or already over, or there's no way to reach
 * them. It gives every detail rather than what changed, so it's still right
 * if she saves twice before sending it.
 */
export function changeMessage(
  b: Booking,
  now: { date: string; minutes: number },
): ChangeMessage | null {
  const over =
    b.date < now.date || (b.date === now.date && b.end_minutes <= now.minutes);
  const phone = b.phone?.replace(/[^\d+]/g, "") ?? "";
  const email = b.email?.trim() ?? "";
  if (b.status === "cancelled" || over || (!phone && !email)) return null;

  const firstName = b.client_name.trim().split(" ")[0];
  const when = `${formatDateLong(b.date)} at ${formatTime12(b.start_minutes)}`;
  const price = Math.max(0, b.price - b.discount);
  return {
    firstName,
    phone,
    email,
    subject: `Your ${b.service_name} appointment has changed`,
    body:
      `Hi ${firstName}, it's ${business.artist.split(" ")[0]} from ${business.name}. ` +
      `Your ${b.service_name} appointment has been updated. ` +
      `It's now ${when}, takes about ${formatDuration(b.duration_minutes)} and is $${price}. ` +
      `Let me know if that works for you.`,
  };
}
