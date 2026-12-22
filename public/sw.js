/*
 * Service worker for the home-screen web app.
 *
 * Without one, a home-screen app that has been force-quit shows a black
 * screen until the network answers. This keeps a copy of the pages and
 * their files on the phone, so the app can draw straight away and still
 * opens with a weak signal or none at all.
 *
 * - Pages: try the network first (so prices and availability stay live),
 *   fall back to the saved copy after a few seconds or when offline.
 * - Next's build files and images: saved once, then served from the phone.
 *   Build files have the content hash in their name, so they never go stale.
 * - Never touched: /admin, /api, /account and /book (private, personal or
 *   live data, filled in for whoever is signed in), non-GET requests
 *   and Next's in-app navigation requests.
 *
 * - The admin app (app.jcbeautylounge.ca) is left alone entirely: there "/"
 *   is the admin, and her bookings must never be saved on the device.
 *
 * Bump VERSION to throw away every saved copy on the next visit.
 */
const IS_ADMIN_APP = self.location.hostname.startsWith("app.");
const VERSION = "v2";
const PAGES = `pages-${VERSION}`;
const ASSETS = `assets-${VERSION}`;
const NETWORK_TIMEOUT_MS = 3000;

// Saved on install so the main pages open even before they've been visited.
const PRECACHE = ["/", "/services", "/faq", "/info", "/about", "/contact"];

self.addEventListener("install", (event) => {
  if (IS_ADMIN_APP) {
    self.skipWaiting();
    return;
  }
  event.waitUntil(
    caches
      .open(PAGES)
      .then((cache) => cache.addAll(PRECACHE))
      .catch(() => {})
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== PAGES && key !== ASSETS)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (IS_ADMIN_APP) return;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (
    url.pathname.startsWith("/admin") ||
    url.pathname.startsWith("/api") ||
    url.pathname.startsWith("/account") ||
    url.pathname.startsWith("/book")
  ) {
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(networkFirst(request));
    return;
  }

  const isAsset =
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/_next/image") ||
    /\.(png|jpe?g|webp|avif|svg|ico|woff2?)$/.test(url.pathname);
  if (isAsset) event.respondWith(cacheFirst(request));
});

async function networkFirst(request) {
  const cache = await caches.open(PAGES);
  const network = fetch(request).then((response) => {
    if (response.ok) cache.put(request, response.clone());
    return response;
  });

  // Whichever comes first: the network, or giving up on it after a pause.
  const timeout = new Promise((resolve) =>
    setTimeout(resolve, NETWORK_TIMEOUT_MS),
  );
  try {
    const response = await Promise.race([network, timeout]);
    if (response) return response;
  } catch {
    // Offline: fall through to the saved copy.
  }

  const saved = (await cache.match(request)) || (await cache.match("/"));
  return saved || network;
}

async function cacheFirst(request) {
  const cache = await caches.open(ASSETS);
  const saved = await cache.match(request);
  if (saved) return saved;
  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone());
  return response;
}

/* ── Notifications (sent by lib/push.ts) ── */

self.addEventListener("push", (event) => {
  let message = {};
  try {
    message = event.data ? event.data.json() : {};
  } catch {
    // Not ours to read: show the plain fallback below.
  }
  // Something must always be shown, or iPhone takes the permission away.
  event.waitUntil(
    self.registration.showNotification(message.title || "JC Beauty", {
      body: message.body || "Open the app to see what's new.",
      icon: "/icons/site-180.png",
      tag: message.tag,
      data: { url: message.url || "/account" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "/account", self.location.origin);
  if (target.origin !== self.location.origin) return;
  event.waitUntil(
    (async () => {
      const open = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const client of open) {
        try {
          await client.focus();
          await client.navigate(target.href);
          return;
        } catch {
          // This window can't be moved: try the next, or open a new one.
        }
      }
      await self.clients.openWindow(target.href);
    })(),
  );
});
