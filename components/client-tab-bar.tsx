"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import styles from "./client-tab-bar.module.css";

const svg = (children: React.ReactNode) => (
  <svg
    viewBox="0 0 24 24"
    width="24"
    height="24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
);

const TABS = [
  {
    href: "/",
    label: "Home",
    icon: svg(<path d="M4 10.5 12 4l8 6.5V20h-5.5v-5.5h-5V20H4z" />),
  },
  {
    href: "/services",
    label: "Services",
    icon: svg(<path d="M9 6.5h11M9 12h11M9 17.5h11M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01" />),
  },
  {
    href: "/book",
    label: "Book",
    icon: svg(
      <>
        <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
        <path d="M3.5 9.5h17M8 3v4M16 3v4M12 12.5v5M9.5 15h5" />
      </>,
    ),
  },
  {
    href: "/account",
    label: "Account",
    icon: svg(
      <>
        <circle cx="12" cy="8.5" r="3.5" />
        <path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" />
      </>,
    ),
  },
];

/**
 * The client app's tab bar. Only shows when the site has been added to the
 * home screen and opened from there (see the CSS), so the website itself is
 * unchanged.
 */
export function ClientTabBar() {
  const pathname = usePathname();

  // Older iPhones report a home-screen app through navigator.standalone
  // rather than the display-mode media query.
  useEffect(() => {
    const nav = navigator as Navigator & { standalone?: boolean };
    if (nav.standalone) document.documentElement.classList.add("standalone");
  }, []);

  return (
    <nav className={`site-chrome ${styles.bar}`} aria-label="App">
      {TABS.map((tab) => {
        const active =
          tab.href === "/"
            ? pathname === "/"
            : pathname === tab.href || pathname.startsWith(`${tab.href}/`);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`${styles.item} ${active ? styles.active : ""}`}
            aria-current={active ? "page" : undefined}
          >
            {tab.icon}
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
