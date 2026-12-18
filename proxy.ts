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
 *
 * On the main site it also renews a signed-in client's cookie on every
 * visit, so clients who use the site stay signed in for good (see
 * lib/client-auth.ts; the cookie name and lifetime are repeated here
 * because proxy runs separately from the rest of the app).
 */
const CLIENT_COOKIE = "jc_client";
const CLIENT_COOKIE_MAX_AGE = 400 * 86_400;

export function proxy(request: NextRequest) {
  const host = request.headers.get("host") ?? "";
  if (!host.startsWith("app.")) {
    const response = NextResponse.next();
    const token = request.cookies.get(CLIENT_COOKIE)?.value;
    if (token) {
      response.cookies.set(CLIENT_COOKIE, token, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: CLIENT_COOKIE_MAX_AGE,
      });
    }
    return response;
  }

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
