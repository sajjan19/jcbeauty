/**
 * Calendar export for a confirmed-in-principle appointment.
 *
 * Everything here runs in the browser from data the client already has, so
 * there's no endpoint exposing bookings and nothing to secure.
 */

/**
 * "2026-12-29" + 660 minutes (+ extra) → "20261229T110000", a wall-clock
 * time with no zone attached.
 *
 * Invites give the studio's local time and name its zone (TZID) rather than
 * converting to UTC here. Converting relies on this machine's copy of the
 * time-zone rules, and those go stale: B.C. moved to permanent daylight time
 * in November 2026, and a server with older rules put every appointment an
 * hour out. The phone or calendar opening the invite applies its own,
 * current rules instead.
 */
export function localStamp(date: string, minutes: number): string {
  const [y, m, d] = date.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d, 0, minutes));
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    `${t.getUTCFullYear()}${pad(t.getUTCMonth() + 1)}${pad(t.getUTCDate())}` +
    `T${pad(t.getUTCHours())}${pad(t.getUTCMinutes())}00`
  );
}

/** 2026-08-04T18:00:00.000Z → "20260804T180000Z" */
export function toIcsStamp(date: Date): string {
  return `${date.toISOString().replace(/[-:]/g, "").split(".")[0]}Z`;
}

/** Long values must be folded at 75 octets, continuation lines start with a space. */
export function fold(line: string): string {
  if (line.length <= 74) return line;
  const chunks: string[] = [line.slice(0, 74)];
  let rest = line.slice(74);
  while (rest.length > 73) {
    chunks.push(` ${rest.slice(0, 73)}`);
    rest = rest.slice(73);
  }
  if (rest) chunks.push(` ${rest}`);
  return chunks.join("\r\n");
}

export function escape(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

export type CalendarEvent = {
  title: string;
  description: string;
  location: string;
  /** "YYYY-MM-DD" in studio-local time */
  date: string;
  /** minutes past midnight, studio-local */
  startMinutes: number;
  durationMinutes: number;
  timeZone: string;
  uid: string;
};

export function buildIcs(event: CalendarEvent): string {
  const start = localStamp(event.date, event.startMinutes);
  const end = localStamp(
    event.date,
    event.startMinutes + event.durationMinutes,
  );

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//JC Beauty//Booking//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${event.uid}`,
    `DTSTAMP:${toIcsStamp(new Date())}`,
    `DTSTART;TZID=${event.timeZone}:${start}`,
    `DTEND;TZID=${event.timeZone}:${end}`,
    `SUMMARY:${escape(event.title)}`,
    `DESCRIPTION:${escape(event.description)}`,
    `LOCATION:${escape(event.location)}`,
    "STATUS:TENTATIVE",
    "BEGIN:VALARM",
    "TRIGGER:-PT24H",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escape(event.title)} tomorrow`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  // iCalendar requires CRLF line endings.
  return lines.map(fold).join("\r\n");
}

/** Google Calendar's "add event" URL, for people who live in a browser tab. */
export function googleCalendarUrl(event: CalendarEvent): string {
  // Local times plus ctz, for the same reason as the invite (see localStamp).
  const start = localStamp(event.date, event.startMinutes);
  const end = localStamp(event.date, event.startMinutes + event.durationMinutes);

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: event.title,
    dates: `${start}/${end}`,
    ctz: event.timeZone,
    details: event.description,
    location: event.location,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
