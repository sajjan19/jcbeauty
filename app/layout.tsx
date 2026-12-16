import type { Metadata } from "next";
import { Playfair_Display, Jost } from "next/font/google";
import "./globals.css";
import { business } from "@/lib/content";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ServiceWorker } from "@/components/service-worker";
import { AnimateOnView } from "@/components/animate-on-view";

// High-contrast Didone, chosen to sit alongside the "JC" in her logo.
const serif = Playfair_Display({
  variable: "--font-serif",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

const sans = Jost({
  variable: "--font-sans",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: `${business.name} | ${business.tagline}`,
    template: `%s | ${business.name}`,
  },
  description: business.description,
  // Full-screen when opened from a phone's home screen.
  appleWebApp: {
    capable: true,
    title: business.name,
    statusBarStyle: "default",
  },
  // app/favicon.ico covers older browsers; the PNG is the sharp version.
  icons: {
    icon: [{ url: "/icons/favicon-512.png", type: "image/png", sizes: "512x512" }],
    apple: "/icons/site-180.png",
  },
  openGraph: {
    title: `${business.name} | ${business.tagline}`,
    description: business.description,
    type: "website",
    locale: "en_CA",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // data-scroll-behavior: Next jumps straight to the top of a new page
  // instead of smooth-scrolling there, which got cut off mid-way. In-page
  // links (like "See certificates") still scroll smoothly.
  return (
    <html
      lang="en"
      className={`${serif.variable} ${sans.variable}`}
      data-scroll-behavior="smooth"
    >
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <SiteHeader />
        <main id="main" style={{ flex: 1 }}>
          {children}
        </main>
        <SiteFooter />
        <ServiceWorker />
        <AnimateOnView />
      </body>
    </html>
  );
}
