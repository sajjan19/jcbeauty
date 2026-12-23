import { networkInterfaces } from "node:os";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // better-sqlite3 is a native module — it must stay a real require() on the
  // server rather than being traced into the bundle.
  serverExternalPackages: ["better-sqlite3"],

  // Development only: lets a phone on the same Wi-Fi run the site from this
  // computer's own address. Restart after changing networks.
  allowedDevOrigins: Object.values(networkInterfaces())
    .flatMap((addresses) => addresses ?? [])
    .filter((a) => a.family === "IPv4" && !a.internal)
    .map((a) => a.address),

  // Gallery photos are sent from the admin through a Server Action, a before
  // and an after together. The usual limit is 1 MB.
  experimental: { serverActions: { bodySizeLimit: "4mb" } },

  // The same as the pages' own `revalidate`, which leaves out
  // stale-while-revalidate: with it, a returning visitor's browser shows its
  // old copy (and old prices) once before the new one.
  expireTime: 60,

  // The service worker must never be cached, or phones keep an old one.
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
        ],
      },
    ];
  },
};

export default nextConfig;
