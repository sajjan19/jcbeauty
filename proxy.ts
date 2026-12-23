import { NextResponse, type NextRequest } from "next/server";
import { APP_HOST } from "@/lib/app-address";

/**
 * app.jcbeautylounge.ca is the clients' app: the same site, but its
 * home is their own page (or the sign-in). Japman's admin is
 * on the main address, at /admin. Both are served by this one app, so they
 * share the same bookings.
 *
 * On the app address:
 * - "/" goes to the client's own page. The homepage is for the website.
 * - Search engines are told to list the main site instead.
 *
 * Locally, http://app.localhost:3100 stands in for the app address.
 *
 * It also renews a signed-in client's cookie on every visit, so clients who
 * use the site stay signed in for good (see lib/client-auth.ts; the cookie
 * name and lifetime are repeated here because proxy runs separately from
 * the rest of the app).
 */
const CLIENT_COOKIE = "jc_client";
const CLIENT_COOKIE_MAX_AGE = 400 * 86_400;

/**
 * A friend's link (/book?friend=code, lib/referrals.ts) is remembered for a
 * month, so they can look around before booking and still get the discount.
 */
const FRIEND_COOKIE = "jc_friend";
const FRIEND_CODE = /^[0-9a-f]{12}$/;

export function proxy(request: NextRequest) {
  const host = request.headers.get("host") ?? "";
  const onApp = APP_HOST.test(host);
  const { pathname } = request.nextUrl;

  if (onApp && pathname === "/") {
    return NextResponse.redirect(new URL("/account", request.url));
  }

  const response = NextResponse.next();
  if (onApp) response.headers.set("X-Robots-Tag", "noindex");
  const friend = pathname === "/book" ? request.nextUrl.searchParams.get("friend") : null;
  if (friend && FRIEND_CODE.test(friend)) {
    response.cookies.set(FRIEND_COOKIE, friend, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 30 * 86_400,
    });
  }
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

export const config = {
  // Pages only: never build files, images, icons, manifests or the API.
  matcher: [
    "/((?!_next/|api/|icons/|.*\\.(?:png|jpg|jpeg|webp|svg|ico|webmanifest|js|txt|xml)$).*)",
  ],
};
