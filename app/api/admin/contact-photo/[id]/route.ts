import { isAdmin } from "@/lib/auth";
import { getClientPhoto } from "@/lib/bookings";

/**
 * A contact's photo, for Japman only. Anyone else gets the same 404 as a
 * photo that doesn't exist.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await isAdmin())) return new Response("Not found", { status: 404 });

  const { id } = await params;
  const photo = Number.isInteger(Number(id)) ? getClientPhoto(Number(id)) : undefined;
  if (!photo) return new Response("Not found", { status: 404 });

  return new Response(new Uint8Array(photo.data), {
    headers: {
      "Content-Type": "image/jpeg",
      // The address changes when the photo does (?v=), so her browser can
      // keep it, but only her browser.
      "Cache-Control": "private, max-age=31536000, immutable",
    },
  });
}
