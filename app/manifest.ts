import type { MetadataRoute } from "next";
import { business } from "@/lib/content";

/**
 * Lets clients add the site to their phone's home screen as an app.
 * The admin has its own manifest (public/admin.webmanifest) so Japman's
 * home-screen icon opens straight to her dashboard.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: business.name,
    short_name: business.name,
    description: business.description,
    start_url: "/",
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
