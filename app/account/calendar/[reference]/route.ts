import { getClientEmail } from "@/lib/client-auth";
import { getBookingByReference } from "@/lib/bookings";
import { bookingIcs } from "@/lib/booking-emails";

/**
 * A signed-in client's appointment as a calendar file. Served from a real
 * address rather than built in the page, because an iPhone home-screen app
 * won't download a file made in the page, but opens this straight into its
 * "Add Event" sheet.
 *
 * Only for the client the booking belongs to: a confirmed invite carries
 * the street address.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ reference: string }> },
) {
  const { reference } = await params;
  const email = await getClientEmail();
  const booking = getBookingByReference(reference);

  if (
    !email ||
    !booking ||
    booking.status === "cancelled" ||
    booking.email.trim().toLowerCase() !== email
  ) {
    return new Response("Not found", { status: 404 });
  }

  return new Response(bookingIcs(booking), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `inline; filename="jc-beauty-${booking.reference}.ics"`,
      "Cache-Control": "private, no-store",
    },
  });
}
