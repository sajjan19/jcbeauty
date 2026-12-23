import "server-only";

/** Whether the mail service is connected. */
export const emailConfigured = () =>
  Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);

/**
 * Sends email through Resend (resend.com), using its HTTP API so there's
 * no package to install.
 *
 * Needs two settings:
 *   RESEND_API_KEY  from the Resend dashboard
 *   EMAIL_FROM      e.g. JC Beauty <hello@jcbeautylounge.ca>, on a domain
 *                   verified in Resend
 *
 * Without them, in development the email is printed to the server log
 * instead, so sign-in still works locally. In production it fails, and the
 * caller tells the person email isn't available.
 */
export async function sendEmail(message: {
  to: string;
  subject: string;
  text: string;
  html?: string;
  /** Where replies go, if not the From address. */
  replyTo?: string;
  /** Files to attach; content is the file's text (e.g. a calendar invite). */
  attachments?: { filename: string; content: string }[];
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;

  if (!key || !from) {
    if (process.env.NODE_ENV !== "production") {
      console.log(
        `\n── Email (not sent: RESEND_API_KEY / EMAIL_FROM not set) ──\n` +
          `To: ${message.to}\nSubject: ${message.subject}\n\n${message.text}\n`,
      );
      return { ok: true };
    }
    return { ok: false, error: "Email isn't set up yet." };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [message.to],
        subject: message.subject,
        text: message.text,
        html: message.html,
        reply_to: message.replyTo,
        attachments: message.attachments?.map((a) => ({
          filename: a.filename,
          content: Buffer.from(a.content).toString("base64"),
        })),
      }),
    });
    if (!res.ok) {
      console.error("Resend refused an email:", res.status, await res.text());
      return { ok: false, error: "The email couldn't be sent." };
    }
    return { ok: true };
  } catch (err) {
    console.error("Couldn't reach Resend:", err);
    return { ok: false, error: "The email couldn't be sent." };
  }
}

/** Escapes text for safe use inside an HTML email. */
export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
