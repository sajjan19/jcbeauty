/**
 * The words in each message a client gets, before Japman changes any (the
 * Messages page in the admin). {service} and the like are filled in when
 * it's sent. Shared by the server and the admin's preview.
 */

import { SITE_URL } from "./site-url";

export type MessageKind =
  | "received"
  | "confirmed"
  | "reminder"
  | "aftercare"
  | "touchup"
  | "cancelled"
  | "changed"
  | "rebook"
  | "secondvisit"
  | "declined";

export type Wording = { subject: string; body: string };

/** What can be filled in, with an example of each for the preview. */
export const FILLS: Record<string, string> = {
  name: "Sofia",
  service: "Brow Lamination",
  date: "Friday, January 15, 2027",
  time: "2:00 PM",
  length: "1 hr 30 min",
  price: "$70",
};

export type MessageInfo = {
  kind: MessageKind;
  label: string;
  when: string;
  /** What goes under her words by itself. */
  adds: string;
  /** She sends it herself, so the greeting is part of her words. */
  byHand?: boolean;
  /** Only ever a text, so it has no subject to change. */
  textOnly?: boolean;
  /** What can be filled in, where it isn't the usual FILLS. */
  fills?: Record<string, string>;
  original: Wording;
};

export const MESSAGES: MessageInfo[] = [
  {
    kind: "received",
    label: "Request received",
    when: "When they book online",
    adds: "the service, time, price, intake form link and how to reach you",
    original: {
      subject: "Request received: {service}, {date}",
      body: "Thank you for booking. I've got your request and will confirm it by email shortly.",
    },
  },
  {
    kind: "confirmed",
    label: "Confirmed",
    when: "When you confirm it",
    adds: "the service, time, studio address, price, intake form link and a calendar invite",
    original: {
      subject: "Confirmed: {service}, {date}",
      body: "Your appointment is confirmed. See you soon!",
    },
  },
  {
    kind: "reminder",
    label: "Reminder",
    when: "The day before",
    adds: "the studio address, price, how to prepare and a button to say they're coming",
    original: {
      subject: "See you tomorrow at {time}: {service}",
      body: "A reminder that your {service} is tomorrow, {date} at {time}.",
    },
  },
  {
    kind: "aftercare",
    label: "Aftercare",
    when: "Two hours after the appointment",
    adds: "the aftercare list, when to come back, their loyalty card and a button to book",
    original: {
      subject: "Your {service} aftercare",
      body: "Thank you for coming in today! Here's how to look after your results.",
    },
  },
  {
    kind: "touchup",
    label: "Time for a touch-up",
    when: "Weeks later, if they haven't booked again",
    adds: "when to rebook, any offer that's on, their loyalty card and a button to book",
    original: {
      subject: "Time for your next {service}?",
      body: "It's been a little while since your {service} on {date}, so it's about time for a touch-up.",
    },
  },
  {
    kind: "cancelled",
    label: "Cancelled",
    when: "When you cancel it",
    adds: "the service, time, your reason if you gave one and a link to book again",
    original: {
      subject: "Cancelled: {service}, {date}",
      body: "Your appointment has been cancelled.",
    },
  },
  {
    kind: "declined",
    label: "Can't make the change",
    when: "When you say no to a move or cancellation they asked for",
    adds: "the appointment as it stands and how to reach you",
    original: {
      subject: "About your {service} on {date}",
      body: "Sorry, I can't make the change you asked for, so your appointment stays as it is: {date} at {time}. Message me if that doesn't work for you.",
    },
  },
  {
    kind: "changed",
    label: "Appointment changed",
    when: "The text or email you send yourself after changing one",
    adds: "",
    byHand: true,
    original: {
      subject: "Your {service} appointment has changed",
      body:
        "Hi {name}, it's Japman from JC Beauty. Your appointment has been updated.\n\n" +
        "Service: {service}\n" +
        "Date: {date}\n" +
        "Time: {time} (about {length})\n" +
        "Price: {price}\n\n" +
        "Let me know if that works for you.",
    },
  },
  {
    kind: "rebook",
    label: "Due for a rebook",
    when: "The text you send yourself from Insights",
    adds: "",
    byHand: true,
    textOnly: true,
    fills: {
      name: "Sofia",
      service: "Brow Lamination",
      date: "November 16",
      every: "every 4 to 6 weeks",
      due: "December 14 to 28",
    },
    original: {
      subject: "Your next {service}",
      body:
        "Hi {name}, it's Japman from JC Beauty. Time to book your next visit?\n\n" +
        "Last visit: {date}\n" +
        "Service: {service}\n" +
        "Next due: {due}\n\n" +
        // Messages pulls a link at the very end out into its own bubble, so
        // there are words after it, and no "https://" to read past.
        `Book here: ${SITE_URL.replace("https://", "")}/book\n\n` +
        "Hope to see you soon!",
    },
  },
  {
    kind: "secondvisit",
    label: "New client, not rebooked",
    when: "The text you send yourself from Insights",
    adds: "",
    byHand: true,
    textOnly: true,
    fills: {
      name: "Sofia",
      service: "Brow Lamination",
      date: "December 20",
      every: "every 4 to 6 weeks",
      due: "January 17 to 31",
    },
    original: {
      subject: "Your next {service}",
      // Doesn't say "first visit": they may have come before the website.
      body:
        "Hi {name}, it's Japman from JC Beauty. Thank you for coming in! " +
        "Want to book your next visit?\n\n" +
        "Service: {service}\n" +
        "Next due: {due}\n\n" +
        `Book here: ${SITE_URL.replace("https://", "")}/book\n\n` +
        "Hope to see you soon!",
    },
  },
];

/** Puts the real details in. Done in one pass, so a name can't add more. */
export function fillIn(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (whole, key: string) =>
    Object.hasOwn(values, key) ? values[key] : whole,
  );
}

/** Anything in {curly brackets} that can't be filled in, or null. */
export function unknownFill(template: string, fills = FILLS): string | null {
  for (const [whole, key] of template.matchAll(/\{([^{}]*)\}/g)) {
    if (!Object.hasOwn(fills, key)) return whole;
  }
  return null;
}
