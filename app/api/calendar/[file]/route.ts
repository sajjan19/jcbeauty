import { buildFeed, isFeedToken } from "@/lib/calendar-feed";

/**
 * Japman's calendar subscription: /api/calendar/<code>.ics
 *
 * The code is the only protection, so a wrong one gets the same plain 404
 * as an address that doesn't exist.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ file: string }> },
) {
  const { file } = await params;
  const token = file.replace(/\.ics$/, "");

  if (!token || !isFeedToken(token)) {
    return new Response("Not found", { status: 404 });
  }

  // Tapping the event's link opens her admin.
  const url = new URL(request.url);
  const adminUrl = url.hostname.endsWith("jcbeautylounge.ca")
    ? "https://jcbeautylounge.ca/admin"
    : `${url.origin}/admin`;

  return new Response(buildFeed(adminUrl), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'inline; filename="jc-beauty.ics"',
      "Cache-Control": "private, no-store",
      // Keeps the address out of search engines if it ever leaks.
      "X-Robots-Tag": "noindex",
    },
  });
}
