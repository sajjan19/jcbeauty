import type { Metadata, Viewport } from "next";
import { Playfair_Display, Jost } from "next/font/google";
import "./globals.css";
import { APP_HOST } from "@/lib/app-address";
import { business } from "@/lib/content";
import { SITE_URL } from "@/lib/site-url";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ServiceWorker } from "@/components/service-worker";
import { ClientNav } from "@/components/client-nav";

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

/*
 * The footer shows her weekly hours, which she changes in the admin. Saving
 * refreshes every page at once; this also rechecks at most once a minute,
 * because each deploy builds the pages without the live database and so
 * starts from the default hours.
 */
export const revalidate = 60;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  // Each page's own address on the main site, so search engines don't list
  // it twice (www, the app address, or links like /book?service=...).
  alternates: { canonical: "./" },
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

/*
 * Lets the page reach the edges of an iPhone's screen. Without this the
 * phone reports no home bar, and the app's tab bar sits underneath it. The
 * header, tab bar and page sides keep themselves clear (env(safe-area-*)).
 */
export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: "#f7f4f0",
};

/**
 * Marks the page as the clients' app (html[data-app]) on the app's address
 * or when opened from a home screen. It then has the app's own navigation
 * (components/client-nav.tsx) instead of the website's menu and footer.
 * Run before anything is drawn, as the pages are the same on both addresses.
 */
const MARK_APP =
  `if(${APP_HOST}.test(location.hostname)||navigator.standalone||` +
  `matchMedia("(display-mode: standalone)").matches)` +
  `document.documentElement.dataset.app="";` +
  // The dashboard's opening (app/account/dashboard-opening.tsx), once a session.
  `if(location.pathname==="/account")try{sessionStorage.jc_dash_opened||` +
  `(document.documentElement.dataset.opening="")}catch{}`;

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
      // The script below adds data-app before React starts.
      suppressHydrationWarning
    >
      <body>
        <script dangerouslySetInnerHTML={{ __html: MARK_APP }} />
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <SiteHeader />
        <main id="main" style={{ flex: 1 }}>
          {children}
        </main>
        <SiteFooter />
        <ClientNav />
        <ServiceWorker />
      </body>
    </html>
  );
}
