import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site-url";

/** Every page that should show up in search. Add new public pages here. */
const PAGES = [
  "/",
  "/services",
  "/services/brow-lamination",
  "/services/brow-sculpt",
  "/services/korean-lash-lift",
  "/services/microneedling",
  "/services/nano-infusion",
  "/gallery",
  "/about",
  "/book",
  "/info",
  "/faq",
  "/contact",
];

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.map((path) => ({ url: new URL(path, SITE_URL).href }));
}
