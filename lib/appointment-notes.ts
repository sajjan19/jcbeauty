import { business, deposit } from "./content";
import { formatDuration } from "./time";

const SITE = "https://jcbeautylounge.ca";

/**
 * The notes in a calendar invite: everything a client might look for on the
 * day, so they don't have to dig out an email.
 *
 * The address isn't repeated here: it's the event's location (the street
 * once confirmed, only the area before that, like the rest of the site).
 */
export function appointmentNotes(a: {
  serviceName: string;
  durationMinutes: number;
  price: number;
  /** Dollars off (the 6th-visit reward), 0 for none. */
  discount: number;
  reference: string;
  confirmed: boolean;
}): string {
  const price = a.discount
    ? `$${a.price - a.discount} ($${a.discount} off, your 6th visit reward)`
    : `$${a.price}`;

  const contact = [`Instagram @${business.instagram}`, `Email ${business.email}`]
    .filter(Boolean)
    .join(" · ");

  return [
    `${a.serviceName} with ${business.artist} (${formatDuration(a.durationMinutes)})`,
    ...(a.confirmed
      ? ["Confirmed.", business.arrival]
      : ["Pending: you'll get an email with the address once it's confirmed."]),
    "",
    ...(business.phone
      ? [`${business.artist.split(" ")[0]}: ${business.phone} (call or text)`]
      : []),
    `Price: ${price}`,
    `Payment: e-transfer to ${business.email} or cash, before you leave.`,
    `Reference: ${a.reference}`,
    "",
    "Good to know:",
    `- Your $${deposit.amount} deposit is non-refundable.`,
    "- 24 hours' notice to cancel or reschedule, or the deposit is forfeited.",
    "- 10-minute grace period; more than 15 minutes late and the appointment is cancelled.",
    `- How to prepare and aftercare: ${SITE}/info`,
    "",
    `Your appointments and loyalty card: ${SITE}/account`,
    `Also: ${contact}`,
  ].join("\n");
}
