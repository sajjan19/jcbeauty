import { isCron } from "@/lib/cron";
import { runScheduledEmails } from "@/lib/scheduled-emails";

/**
 * Sends whatever reminder and aftercare emails are due. Called every few
 * minutes by the server itself (instrumentation.ts); could also be called
 * by an outside scheduler with the same header.
 */
export async function POST(request: Request) {
  if (!isCron(request)) return new Response("Forbidden", { status: 403 });

  const result = await runScheduledEmails();
  return Response.json(result);
}
