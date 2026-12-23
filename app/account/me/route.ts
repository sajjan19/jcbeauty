import { findClientByContact } from "@/lib/bookings";
import { getClientEmail } from "@/lib/client-auth";
import { referralAmount } from "@/lib/referrals";

/**
 * The signed-in client's own name, for the app's sidebar. The sidebar is on
 * pages that are the same for everyone, so it asks for the name separately.
 * Takes no input: it only ever answers about whoever is signed in here.
 */
export async function GET() {
  const email = await getClientEmail();
  const client = email ? findClientByContact(email) : null;
  return Response.json(
    {
      signedIn: Boolean(email),
      name: client?.name ?? "",
      refer: Boolean(client) && referralAmount() > 0,
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
