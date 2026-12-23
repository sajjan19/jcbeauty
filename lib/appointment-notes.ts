import { business } from "./content";

/** How to reach and pay her, from her profile. */
export type Contact = { phone: string | null; payTo: string };

/**
 * The notes in a calendar invite: only what a client needs on the day,
 * short enough to read at a glance. The title already names the service, the
 * event's times give the length, and the location is the address (the street
 * once confirmed, only the area before that, like the rest of the site).
 */
export function appointmentNotes(a: {
  serviceName: string;
  durationMinutes: number;
  price: number;
  /** Dollars off (the 6th-visit reward or an offer), 0 for none. */
  discount: number;
  reference: string;
  confirmed: boolean;
  contact: Contact;
}): string {
  const price = a.discount
    ? `$${a.price - a.discount} ($${a.discount} off)`
    : `$${a.price}`;

  return [
    a.confirmed
      ? business.arrival
      : "Not confirmed yet. The address comes by email once it is.",
    "",
    ...(a.contact.phone ? [`Call or text: ${a.contact.phone}`] : []),
    `Price: ${price}`,
    `Pay: cash or e-transfer to ${a.contact.payTo}`,
    `Ref: ${a.reference}`,
    "",
    "Cancel or reschedule 24 hours ahead.",
    "Over 15 minutes late and the appointment is cancelled.",
    "Prep & aftercare: jcbeautylounge.ca/info",
  ].join("\n");
}
