import { NextResponse, type NextRequest } from "next/server";

/**
 * app.jcbeautylounge.ca is Japman's admin app; the main domain is the
 * public site. Both are served by this one app, so they share the same
 * bookings.
 *
 * On the app address:
 * - "/" shows the admin, so the app opens straight onto her calendar.
 * - Admin pages (/admin, /admin/forms/…) work as normal.
 * - Anything else (a public page) goes to the same page on the main site.
 *
 * Locally, http://app.localhost:3100 stands in for the app address.
 */
export function proxy(request: NextRequest) {
  const host = request.headers.get("host") ?? "";
  if (!host.startsWith("app.")) return NextResponse.next();

  const { pathname } = request.nextUrl;

  if (pathname === "/") {
    return NextResponse.rewrite(new URL("/admin", request.url));
  }

  if (pathname.startsWith("/admin")) return NextResponse.next();

  // A public page: send it to the main site.
  const site = new URL(request.url);
  site.host = host.slice("app.".length);
  return NextResponse.redirect(site);
}

export const config = {
  // Pages only: never build files, images, icons, manifests or the API.
  matcher: [
    "/((?!_next/|api/|icons/|.*\\.(?:png|jpg|jpeg|webp|svg|ico|webmanifest|js|txt|xml)$).*)",
  ],
};
