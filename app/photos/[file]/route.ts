import { isAdmin } from "@/lib/auth";
import { isPhotoPublic, readPhoto } from "@/lib/site-content";

/**
 * Photos added in the admin: /photos/{id}.jpg, and {id}-s.jpg for the small
 * one. Once she takes one down, only she can open it.
 */
export async function GET(_request: Request, { params }: RouteContext<"/photos/[file]">) {
  const { file } = await params;
  const match = /^([a-f0-9]{24})(-s)?\.jpg$/.exec(file);
  if (!match) return new Response("Not found", { status: 404 });

  const open = isPhotoPublic(match[1]);
  const photo = open || (await isAdmin()) ? readPhoto(match[1], Boolean(match[2])) : null;
  if (!photo) return new Response("Not found", { status: 404 });

  return new Response(new Uint8Array(photo), {
    headers: {
      "Content-Type": "image/jpeg",
      // An hour, so a photo that's taken down doesn't linger.
      "Cache-Control": open ? "public, max-age=3600" : "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
