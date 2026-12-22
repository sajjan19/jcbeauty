import "server-only";

import { visitOf, type Booking } from "./bookings";
import { appointmentNotes } from "./appointment-notes";
import { buildIcs } from "./calendar";
import { business, careGuideFor, deposit, scheduling } from "./content";
import { escapeHtml, sendEmail } from "./email";
import { intakeStatusFor } from "./intake-store";
import { loyalty, loyaltyFor } from "./loyalty";
import { bestPromotion } from "./promotions";
import { sendPushTo, type PushMessage } from "./push";
import { db } from "./db";
import { addDays, formatDateLong, formatDateShort, formatTime12, studioNow } from "./time";
import { visitUrl } from "./visit-link";

/**
 * The emails a client gets about an appointment:
 *
 * - received:  they asked online; she hasn't confirmed yet
 * - confirmed: she confirmed it (or booked it in for them). Carries the
 *              street address, which the site keeps private until now, and
 *              a calendar invite that replaces the "pending" one from the
 *              booking page (same UID).
 * - cancelled: she cancelled it, with her reason if she gave one
 * - reminder:  the day before (lib/scheduled-emails.ts): how to prepare,
 *              where to go, and a button to say they're coming
 *
 * Everything before the visit (received, confirmed, reminder) asks for the
 * intake form when they haven't signed one for this service, or theirs is
 * over a year old, so she isn't chasing it at the door.
 * - aftercare: a couple of hours after: aftercare, when to come back, their
 *              loyalty card and a button to book again
 * - touchup:   weeks later, when it's due again and nothing is booked
 *              (lib/touch-ups.ts): a nudge with a button to book the same
 *              service, and any offer on it
 *
 * Never throws: a failed email is logged and the booking carries on.
 * Returns whether it was handed to the mail service.
 */

const SITE = "https://jcbeautylounge.ca";

export type BookingEmailKind =
  | "received"
  | "confirmed"
  | "cancelled"
  | "reminder"
  | "aftercare"
  | "touchup";

type Section = { title: string; items: string[] };

type Content = {
  subject: string;
  intro: string;
  lines: [string, string][];
  /** A call to action; shown before the sections unless `last`. */
  button?: { label: string; url: string; last?: boolean };
  sections?: Section[];
  outro: string[];
};

export async function sendBookingEmail(
  kind: BookingEmailKind,
  booking: Booking,
): Promise<boolean> {
  if (!booking.email?.trim()) return false;

  try {
    // Several services booked together are written up as one visit, except
    // a cancellation (of that one service) and aftercare (its own advice).
    const visit =
      kind === "cancelled" || kind === "aftercare" || kind === "touchup"
        ? [booking]
        : visitOf(booking);
    const merged = mergeVisit(visit);
    // The same news on their phone, if they've turned notifications on.
    await notifyOnce(kind, merged, visit[0].id);
    const c = content(kind, merged, visit);
    const firstName = booking.client_name.split(" ")[0] || "there";

    const result = await sendEmail({
      to: booking.email,
      subject: c.subject,
      text: toText(c, firstName),
      html: toHtml(c, firstName),
      // Replies reach her own inbox.
      replyTo: business.email,
      attachments:
        kind === "confirmed"
          ? [{ filename: "appointment.ics", content: bookingIcs(merged) }]
          : undefined,
    });
    if (!result.ok) {
      console.error(`Booking email (${kind}) not sent:`, result.error);
    }
    return result.ok;
  } catch (err) {
    console.error(`Booking email (${kind}) failed:`, err);
    return false;
  }
}

/* ── Notifications ─────────────────────────────────────────────────── */

/** What shows on their lock screen, for the kinds worth a buzz. */
function notification(kind: BookingEmailKind, b: Booking): PushMessage | null {
  const when = `${formatDateShort(b.date)} at ${formatTime12(b.start_minutes)}`;
  switch (kind) {
    case "confirmed":
      return {
        title: "Your appointment is confirmed",
        body: `${b.service_name}, ${when}. See you then!`,
        url: "/account",
        tag: `booking-${b.id}`,
      };
    case "reminder":
      return {
        title: `See you tomorrow at ${formatTime12(b.start_minutes)}`,
        body: `${b.service_name} with Japman.`,
        url: "/account",
        tag: `booking-${b.id}`,
      };
    case "cancelled":
      return {
        title: "Appointment cancelled",
        body: `${b.service_name}, ${when}. Tap to book another time.`,
        url: "/book",
        tag: `booking-${b.id}`,
      };
    case "touchup": {
      const guide = careGuideFor(b.service_slug);
      const name = guide?.touchUpName ?? "next appointment";
      return {
        title: `Time for your ${name}?`,
        body: `Your last ${b.service_name} was on ${formatDateShort(b.date)}. Tap to book.`,
        url: `/book?service=${b.service_slug}`,
        tag: `touchup-${b.service_slug}`,
      };
    }
    default:
      return null;
  }
}

/**
 * Sends the notification at most once per visit and kind, whatever happens
 * to the email (which is retried on its own if it fails).
 */
async function notifyOnce(kind: BookingEmailKind, b: Booking, visitId: number) {
  const message = notification(kind, b);
  if (!message || !b.email) return;
  try {
    const claimed = db
      .prepare(
        `INSERT OR IGNORE INTO booking_emails (booking_id, kind, sent_at) VALUES (?, ?, ?)`,
      )
      .run(visitId, `push-${kind}`, Date.now());
    if (claimed.changes === 0) return;
    await sendPushTo(b.email, message);
  } catch (err) {
    console.error(`Notification (${kind}) failed:`, err);
  }
}

/**
 * A visit of several services as one booking: their names together, the
 * first one's start and reference, the last one's end, prices added up.
 */
export function mergeVisit(visit: Booking[]): Booking {
  if (visit.length <= 1) return visit[0];
  const first = visit[0];
  const last = visit[visit.length - 1];
  return {
    ...first,
    service_name: visit.map((v) => v.service_name).join(" + "),
    price: visit.reduce((sum, v) => sum + v.price, 0),
    discount: visit.reduce((sum, v) => sum + v.discount, 0),
    // Offers and the reward on different services, named together.
    discount_note:
      [
        ...new Set(
          visit
            .filter((v) => v.discount > 0)
            .map((v) => v.discount_note || "your 6th visit reward"),
        ),
      ].join(" and ") || null,
    duration_minutes: last.end_minutes - first.start_minutes,
    end_minutes: last.end_minutes,
  };
}

function content(
  kind: BookingEmailKind,
  b: Booking,
  visit: Booking[] = [b],
): Content {
  const several = visit.length > 1;
  const date = formatDateLong(b.date);
  const time = formatTime12(b.start_minutes);
  const when = `${date} at ${time}`;
  const price = b.discount
    ? `$${b.price - b.discount} ($${b.discount} off: ${b.discount_note || "your 6th visit reward"})`
    : `$${b.price}`;
  const contact = business.phone
    ? `Questions or need to change it? Reply to this email, or call or text ${business.phone}.`
    : `Questions or need to change it? Reply to this email or message @${business.instagram} on Instagram.`;
  // Before-visit advice for every service in the visit, without repeats.
  const guides = visit
    .map((v) => careGuideFor(v.service_slug))
    .filter((g): g is NonNullable<typeof g> => Boolean(g));
  const guide = guides[0] ?? null;
  const beforeItems = [...new Set(guides.flatMap((g) => g.before))];

  // A form is signed per service, so a visit can owe more than one.
  const intakeAsks = visit.flatMap((v) => {
    const intake = intakeStatusFor(v.email, v.service_slug, v.phone);
    if (!intake.needed) return [];
    const url = `${SITE}/intake?service=${encodeURIComponent(v.service_slug)}`;
    return [
      intake.reason === "expired"
        ? `Your intake form for ${v.service_name} is over a year old, so please fill it in again before your visit (2 minutes): ${url}`
        : `As it's your first ${v.service_name}, please fill in the intake form before your visit (2 minutes): ${url}`,
    ];
  });
  const intakeAsk = intakeAsks.length ? intakeAsks.join("\n") : null;
  const serviceLabel = several ? "Services" : "Service";
  const serviceValue = several
    ? visit
        .map((v) => `${v.service_name} (${formatTime12(v.start_minutes)})`)
        .join(", ")
    : b.service_name;

  if (kind === "received") {
    return {
      subject: `Request received: ${b.service_name}, ${date}`,
      intro:
        "Thank you for booking. I've got your request and will confirm it by email shortly.",
      lines: [
        [serviceLabel, serviceValue],
        ["When", when],
        ["Price", price],
        ...(several
          ? [["Deposit", `$${deposit.amount * visit.length} ($${deposit.amount} per service)`] as [string, string]]
          : []),
        ["Reference", b.reference],
      ],
      outro: [
        "Your time is held while I look it over. Once it's confirmed I'll send the address.",
        ...intakeAsks,
        contact,
      ],
    };
  }

  if (kind === "confirmed") {
    return {
      subject: `Confirmed: ${b.service_name}, ${date}`,
      intro: "Your appointment is confirmed. See you soon!",
      lines: [
        [serviceLabel, serviceValue],
        ["When", when],
        ["Address", business.address],
        ["Entrance", business.arrival],
        ["Price", price],
        ["Reference", b.reference],
      ],
      outro: [
        ...intakeAsks,
        "The attached invite adds it to your calendar.",
        `Before you come, have a look at the booking policies and how to prepare: ${SITE}/info`,
        contact,
      ],
    };
  }

  if (kind === "reminder") {
    return {
      subject: `See you tomorrow at ${time}: ${b.service_name}`,
      intro: `A reminder that your ${b.service_name} is tomorrow, ${when}.`,
      lines: [
        ["Address", business.address],
        ["Entrance", business.arrival],
        ["Price", price],
        ["Pay", `Cash or e-transfer to ${business.email}`],
      ],
      button: { label: "Yes, I'll be there", url: visitUrl(b.reference) },
      sections: [
        ...(intakeAsk
          ? [{ title: "Your intake form (still needed)", items: intakeAsks }]
          : []),
        ...(beforeItems.length
          ? [{ title: "Before you come", items: beforeItems }]
          : []),
        {
          title: "Good to know",
          items: [
            "Please arrive on time. After 15 minutes late the appointment is cancelled.",
            "Can't make it? Let me know as soon as you can.",
          ],
        },
      ],
      outro: [contact],
    };
  }

  if (kind === "touchup") {
    const card = loyaltyFor(b.email);
    const toGo = loyalty.stampsNeeded - card.stamps;
    // An offer on this service, on now: worth mentioning.
    const offer = bestPromotion(b.service_slug, studioNow().date, b.price);
    return {
      subject: `Time for your ${guide?.touchUpName ?? "next appointment"}?`,
      intro: `It's been a little while since your ${b.service_name} on ${formatDateLong(b.date)}, so it's about time for a touch-up.`,
      lines: [],
      sections: [
        {
          title: "Worth knowing",
          items: [
            ...(guide ? [guide.rebook] : []),
            ...(offer
              ? [
                  `${offer.promo.title}: $${offer.amount} off ${b.service_name} until ${formatDateLong(offer.promo.ends)}.${offer.promo.details ? ` ${offer.promo.details}` : ""}`,
                ]
              : []),
            card.rewardReady
              ? `Your next appointment is $${loyalty.reward} off, your 6th visit reward.`
              : `${toGo} more ${toGo === 1 ? "visit" : "visits"} until $${loyalty.reward} off.`,
          ],
        },
      ],
      button: {
        label: `Book ${b.service_name}`,
        url: `${SITE}/book?service=${encodeURIComponent(b.service_slug)}`,
      },
      outro: [
        "Already booked somewhere in your calendar, or want something different? Just reply to this email.",
      ],
    };
  }

  if (kind === "aftercare") {
    // Today's visit earns its stamp from tomorrow, so count as of then.
    const card = loyaltyFor(b.email, addDays(b.date, 1));
    const toGo = loyalty.stampsNeeded - card.stamps;
    return {
      subject: `Your ${b.service_name} aftercare`,
      intro: "Thank you for coming in today! Here's how to look after your results.",
      lines: [],
      sections: [
        ...(guide ? [{ title: "Aftercare", items: guide.after }] : []),
        {
          title: "When to come back",
          items: [
            ...(guide ? [guide.rebook] : []),
            card.rewardReady
              ? `Your next appointment is $${loyalty.reward} off, your 6th visit reward.`
              : `${toGo} more ${toGo === 1 ? "visit" : "visits"} until $${loyalty.reward} off. See your card at ${SITE}/account`,
          ],
        },
      ],
      button: {
        label: "Book your next appointment",
        url: `${SITE}/book?service=${encodeURIComponent(b.service_slug)}`,
        last: true,
      },
      outro: [
        business.phone
          ? `Anything unexpected while it heals? Reply to this email or text ${business.phone}.`
          : "Anything unexpected while it heals? Reply to this email.",
        `Love your results? Tag @${business.instagram} on Instagram.`,
      ],
    };
  }

  return {
    subject: `Cancelled: ${b.service_name}, ${date}`,
    intro: "Your appointment has been cancelled.",
    lines: [
      ["Service", b.service_name],
      ["Was", when],
      ...(b.cancel_reason ? [["Note", b.cancel_reason] as [string, string]] : []),
      ["Reference", b.reference],
    ],
    outro: [`You can book a new time whenever suits you: ${SITE}/book`, contact],
  };
}

function toText(c: Content, firstName: string): string {
  return [
    `Hi ${firstName},`,
    "",
    c.intro,
    ...(c.lines.length
      ? ["", ...c.lines.map(([label, value]) => `${label}: ${value}`)]
      : []),
    ...(c.button && !c.button.last ? ["", `${c.button.label}: ${c.button.url}`] : []),
    ...(c.sections ?? []).flatMap((s) => [
      "",
      s.title,
      ...s.items.map((i) => `- ${i}`),
    ]),
    ...(c.button?.last ? ["", `${c.button.label}: ${c.button.url}`] : []),
    "",
    ...c.outro,
    "",
    business.artist,
    business.name,
  ].join("\n");
}

function toHtml(c: Content, firstName: string): string {
  const lines = c.lines.length
    ? `<table style="border-collapse:collapse;margin:16px 0;width:100%">` +
      c.lines
        .map(
          ([label, value]) =>
            `<tr><td style="padding:6px 16px 6px 0;color:#8a7d70;font-size:13px;vertical-align:top;white-space:nowrap">${escapeHtml(label)}</td>` +
            `<td style="padding:6px 0">${escapeHtml(value)}</td></tr>`,
        )
        .join("") +
      `</table>`
    : "";

  const button = c.button
    ? `<p style="margin:24px 0"><a href="${escapeHtml(c.button.url)}" ` +
      `style="display:inline-block;background:#16130f;color:#fffdfb;text-decoration:none;padding:14px 24px;border-radius:2px;font-size:14px;letter-spacing:0.08em;text-transform:uppercase">` +
      `${escapeHtml(c.button.label)}</a></p>`
    : "";

  const sections = (c.sections ?? [])
    .map(
      (s) =>
        `<p style="margin:24px 0 8px;font-weight:bold">${escapeHtml(s.title)}</p>` +
        `<ul style="margin:0;padding-left:20px">` +
        s.items.map((i) => `<li style="margin:4px 0">${linkify(escapeHtml(i))}</li>`).join("") +
        `</ul>`,
    )
    .join("");

  return (
    `<div style="font-family:Helvetica,Arial,sans-serif;color:#2a2522;line-height:1.55;max-width:520px">` +
    `<p>Hi ${escapeHtml(firstName)},</p>` +
    `<p>${escapeHtml(c.intro)}</p>` +
    lines +
    (c.button?.last ? "" : button) +
    sections +
    (c.button?.last ? button : "") +
    c.outro.map((p) => `<p>${linkify(escapeHtml(p))}</p>`).join("") +
    `<p style="margin-top:24px">${escapeHtml(business.artist)}<br>` +
    `<span style="color:#8a7d70">${escapeHtml(business.name)}</span></p></div>`
  );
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
