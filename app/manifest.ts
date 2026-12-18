import type { MetadataRoute } from "next";
import { business } from "@/lib/content";

/**
 * Lets clients add the site to their phone's home screen as an app, with
 * its own tab bar (components/client-tab-bar.tsx).
 * The admin has its own manifest (public/admin.webmanifest) so Japman's
 * home-screen icon opens straight to her dashboard.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: business.name,
    short_name: business.name,
    description: business.description,
    // The installed app is the client's app: it opens on their loyalty card
    // and appointments (or the sign-in, the first time).
    start_url: "/account",
    scope: "/",
    display: "standalone",
    background_color: "#f7f4f0",
    theme_color: "#f7f4f0",
    icons: [
      { src: "/icons/site-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/site-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
