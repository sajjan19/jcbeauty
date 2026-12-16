import type { Metadata } from "next";

/**
 * Admin pages point at their own manifest and icon, so "Add to Home Screen"
 * from here makes a "JC Admin" app that opens on the dashboard rather than
 * the public site.
 */
export const metadata: Metadata = {
  manifest: "/admin.webmanifest",
  appleWebApp: { capable: true, title: "JC Admin", statusBarStyle: "default" },
  icons: {
    icon: [{ url: "/icons/favicon-512.png", type: "image/png", sizes: "512x512" }],
    apple: "/icons/admin-180.png",
  },
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
