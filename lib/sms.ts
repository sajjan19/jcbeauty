import "server-only";

/**
 * Sends text messages through Twilio (twilio.com), using its HTTP API so
 * there's no package to install.
 *
 * Needs these settings:
 *   TWILIO_ACCOUNT_SID   from the Twilio console (starts AC…)
 *   TWILIO_AUTH_TOKEN    from the Twilio console
 *   TWILIO_FROM          the Twilio number texts come from, e.g. +16045550123
 *                        (or TWILIO_MESSAGING_SERVICE_SID instead, MG…)
 *
 * Without them, in development the text is printed to the server log
 * instead, so sign-in still works locally. In production it fails, and the
 * caller says texting isn't available.
 */

/** "(604) 555-0123", "604.555.0123", "+1 604 555 0123" → "+16045550123". */
export function toE164(phone: string): string | null {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
  return null;
}

export function smsConfigured(): boolean {
  return Boolean(
    process.env.TWILIO_ACCOUNT_SID &&
      process.env.TWILIO_AUTH_TOKEN &&
      (process.env.TWILIO_FROM || process.env.TWILIO_MESSAGING_SERVICE_SID),
  );
}

export async function sendSms(
  to: string,
  body: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const number = toE164(to);
  if (!number) return { ok: false, error: "That isn't a phone number texts can go to." };

  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_FROM;
  const service = process.env.TWILIO_MESSAGING_SERVICE_SID;

  if (!sid || !token || (!from && !service)) {
    if (process.env.NODE_ENV !== "production") {
      console.log(
        `\n── Text (not sent: Twilio settings not set) ──\nTo: ${number}\n\n${body}\n`,
      );
      return { ok: true };
    }
    return { ok: false, error: "Texting isn't set up yet." };
  }

  const form = new URLSearchParams({ To: number, Body: body });
  if (service) form.set("MessagingServiceSid", service);
  else form.set("From", from!);

  try {
    const res = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString("base64")}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: form,
      },
    );
    if (!res.ok) {
      console.error("Twilio refused a text:", res.status, await res.text());
      return { ok: false, error: "The text couldn't be sent." };
    }
    return { ok: true };
  } catch (err) {
    console.error("Couldn't reach Twilio:", err);
    return { ok: false, error: "The text couldn't be sent." };
  }
}
