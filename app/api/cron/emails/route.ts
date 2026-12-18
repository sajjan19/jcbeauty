import crypto from "node:crypto";
import { runScheduledEmails } from "@/lib/scheduled-emails";

/**
 * Sends whatever reminder and aftercare emails are due. Called every few
 * minutes by the server itself (instrumentation.ts); could also be called
 * by an outside scheduler with the same header.
 *
 * Needs `x-cron-key` to match ADMIN_SECRET, so nobody else can trigger it.
 */
export async function POST(request: Request) {
  const secret = process.env.ADMIN_SECRET;
  const given = request.headers.get("x-cron-key") ?? "";
  const ok =
    Boolean(secret) &&
    given.length === secret!.length &&
    crypto.timingSafeEqual(Buffer.from(given), Buffer.from(secret!));
  if (!ok) return new Response("Forbidden", { status: 403 });

  const result = await runScheduledEmails();
  return Response.json(result);
}
