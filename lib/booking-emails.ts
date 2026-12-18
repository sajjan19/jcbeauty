import "server-only";

import type { Booking } from "./bookings";
import { appointmentNotes } from "./appointment-notes";
import { buildIcs } from "./calendar";
import { business, scheduling } from "./content";
import { escapeHtml, sendEmail } from "./email";
import { formatDateLong, formatTime12 } from "./time";

/**
 * The emails a client gets about an appointment:
 *
 * - received:  they asked online; she hasn't confirmed yet
 * - confirmed: she confirmed it (or booked it in for them). Carries the
 *              street address, which the site keeps private until now, and
 *              a calendar invite that replaces the "pending" one from the
 *              booking page (same UID).
 * - cancelled: she cancelled it, with her reason if she gave one
 *
 * Never throws: a failed email is logged and the booking carries on.
 */

const SITE = "https://jcbeautylounge.ca";

type Kind = "received" | "confirmed" | "cancelled";

export async function sendBookingEmail(
  kind: Kind,
  booking: Booking,
): Promise<void> {
  if (!booking.email?.trim()) return;

  try {
    const { subject, intro, lines, outro } = content(kind, booking);
    const firstName = booking.client_name.split(" ")[0] || "there";

    const text = [
      `Hi ${firstName},`,
      "",
      intro,
      "",
      ...lines.map(([label, value]) => `${label}: ${value}`),
      "",
      ...outro,
      "",
      business.artist,
      business.name,
    ].join("\n");

    const html =
      `<div style="font-family:Helvetica,Arial,sans-serif;color:#2a2522;line-height:1.55;max-width:520px">` +
      `<p>Hi ${escapeHtml(firstName)},</p>` +
      `<p>${escapeHtml(intro)}</p>` +
      `<table style="border-collapse:collapse;margin:16px 0;width:100%">` +
      lines
        .map(
          ([label, value]) =>
            `<tr><td style="padding:6px 16px 6px 0;color:#8a7d70;font-size:13px;vertical-align:top;white-space:nowrap">${escapeHtml(label)}</td>` +
            `<td style="padding:6px 0">${escapeHtml(value)}</td></tr>`,
        )
        .join("") +
      `</table>` +
      outro.map((p) => `<p>${linkify(escapeHtml(p))}</p>`).join("") +
      `<p style="margin-top:24px">${escapeHtml(business.artist)}<br>` +
      `<span style="color:#8a7d70">${escapeHtml(business.name)}</span></p></div>`;

    const result = await sendEmail({
      to: booking.email,
      subject,
      text,
      html,
      // Replies reach her own inbox.
      replyTo: business.email,
      attachments:
        kind === "confirmed"
          ? [{ filename: "appointment.ics", content: bookingIcs(booking) }]
          : undefined,
    });
    if (!result.ok) {
      console.error(`Booking email (${kind}) not sent:`, result.error);
    }
  } catch (err) {
    console.error(`Booking email (${kind}) failed:`, err);
  }
}

function content(kind: Kind, b: Booking) {
  const when = `${formatDateLong(b.date)} at ${formatTime12(b.start_minutes)}`;
  const price = b.discount
    ? `$${b.price - b.discount} ($${b.discount} off: your 6th visit reward)`
    : `$${b.price}`;
  const contact = business.phone
    ? `Questions or need to change it? Reply to this email, text ${business.phone} or message @${business.instagram} on Instagram.`
    : `Questions or need to change it? Reply to this email or message @${business.instagram} on Instagram.`;

  if (kind === "received") {
    return {
      subject: `Request received: ${b.service_name}, ${formatDateLong(b.date)}`,
      intro:
        "Thank you for booking. I've got your request and will confirm it by email shortly.",
      lines: [
        ["Service", b.service_name],
        ["When", when],
        ["Price", price],
        ["Reference", b.reference],
      ] as [string, string][],
      outro: [
        "Your time is held while I look it over. Once it's confirmed I'll send the address.",
        contact,
      ],
    };
  }

  if (kind === "confirmed") {
    return {
      subject: `Confirmed: ${b.service_name}, ${formatDateLong(b.date)}`,
      intro: "Your appointment is confirmed. See you soon!",
      lines: [
        ["Service", b.service_name],
        ["When", when],
        ["Address", business.address],
        ["Entrance", business.arrival],
        ["Price", price],
        ["Reference", b.reference],
      ] as [string, string][],
      outro: [
        "The attached invite adds it to your calendar.",
        `Before you come, have a look at the booking policies and how to prepare: ${SITE}/info`,
        contact,
      ],
    };
  }

  return {
    subject: `Cancelled: ${b.service_name}, ${formatDateLong(b.date)}`,
    intro: "Your appointment has been cancelled.",
    lines: [
      ["Service", b.service_name],
      ["Was", when],
      ...(b.cancel_reason ? [["Note", b.cancel_reason]] : []),
      ["Reference", b.reference],
    ] as [string, string][],
    outro: [`You can book a new time whenever suits you: ${SITE}/book`, contact],
  };
}

/**
 * A calendar invite for a booking. Confirmed ones carry the street address;
 * requests only the area, like the site.
 */
export function bookingIcs(b: Booking): string {
  const confirmed = b.status === "confirmed";
  const ics = buildIcs({
    title: `${b.service_name} at ${business.name}`,
    description: appointmentNotes({
      serviceName: b.service_name,
      durationMinutes: b.end_minutes - b.start_minutes,
      price: b.price,
      discount: b.discount,
      reference: b.reference,
      confirmed,
    }),
    location: confirmed ? business.address : business.area,
    date: b.date,
    startMinutes: b.start_minutes,
    durationMinutes: b.end_minutes - b.start_minutes,
    timeZone: scheduling.timezone,
    // The same UID as the booking page's invite, so it updates that one.
    uid: `${b.reference}@jcbeauty`,
  });
  return confirmed ? ics.replace("STATUS:TENTATIVE", "STATUS:CONFIRMED") : ics;
}

function linkify(html: string): string {
  return html.replace(
    /(https:\/\/[^\s<]+)/g,
    '<a href="$1" style="color:#a68763">$1</a>',
  );
}
