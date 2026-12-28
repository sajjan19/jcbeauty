import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site-url";

/**
 * Private pages (admin, account, intake, visits) aren't listed here: they
 * carry their own "noindex", which a search engine has to be able to read.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/api/" },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
