import type { Metadata, Viewport } from "next";
import "./admin.css";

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

/*
 * Full screen on iPhone: the page reaches under the home indicator (the
 * tab bar pads itself clear of it), and the status bar matches the app.
 */
export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: "#f7f4f0",
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // .admin-app tells the site's header and footer to hide (globals.css).
  return <div className="admin-app">{children}</div>;
}
