"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/logo";
import styles from "./admin-nav.module.css";

export type AdminTab =
  | "bookings"
  | "upcoming"
  | "pending"
  | "cancelled"
  | "contacts"
  | "timeoff"
  | "insights"
  | "offers";

type Item = {
  tab: AdminTab;
  label: string;
  href: string;
  icon: React.ReactNode;
  /** Left out of the phone's bottom bar (it holds five), shown elsewhere. */
  sidebarOnly?: boolean;
};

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

const ITEMS: Item[] = [
  {
    tab: "bookings",
    label: "Calendar",
    href: "/admin",
    icon: svg(
      <>
        <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
        <path d="M3.5 9.5h17M8 3v4M16 3v4" />
        <path d="M8 13.5h.01M12 13.5h.01M16 13.5h.01M8 17h.01M12 17h.01" />
      </>,
    ),
  },
  {
    tab: "upcoming",
    label: "Upcoming",
    href: "/admin?tab=upcoming",
    icon: svg(
      <path d="M9 6.5h11M9 12h11M9 17.5h11M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01" />,
    ),
  },
  {
    tab: "pending",
    label: "Awaiting",
    href: "/admin?tab=pending",
    icon: svg(
      <>
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 7.5V12l3 2" />
      </>,
    ),
  },
  {
    tab: "cancelled",
    label: "Cancelled",
    href: "/admin?tab=cancelled",
    sidebarOnly: true,
    icon: svg(
      <>
        <circle cx="12" cy="12" r="8.5" />
        <path d="M9 9l6 6M15 9l-6 6" />
      </>,
    ),
  },
  {
    tab: "contacts",
    label: "Contacts",
    href: "/admin?tab=contacts",
    icon: svg(
      <>
        <circle cx="12" cy="8.5" r="3.5" />
        <path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" />
      </>,
    ),
  },
  {
    tab: "timeoff",
    label: "Time off",
    href: "/admin?tab=timeoff",
    icon: svg(
      <>
        <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
        <path d="M3.5 9.5h17M8 3v4M16 3v4M9.5 13l5 5M14.5 13l-5 5" />
      </>,
    ),
  },
  {
    tab: "insights",
    label: "Insights",
    href: "/admin?tab=insights",
    sidebarOnly: true,
    icon: svg(<path d="M4 20V10M10 20V4M16 20v-7M21 20H3" />),
  },
  {
    tab: "offers",
    label: "Offers",
    href: "/admin?tab=offers",
    sidebarOnly: true,
    icon: svg(
      <>
        <path d="M3.5 12.5V4.5a1 1 0 0 1 1-1h8l8 8a1.5 1.5 0 0 1 0 2.1l-6.9 6.9a1.5 1.5 0 0 1-2.1 0z" />
        <circle cx="8" cy="8" r="1.5" />
      </>,
    ),
  },
];

/**
 * The admin app's navigation: a sidebar on a Mac (or any wide screen) and
 * an iPhone-style tab bar along the bottom on a phone. On a keyboard, the
 * number keys 1 to 6 jump between sections.
 */
export function AdminNav({
  tab,
  counts,
  signOut,
}: {
  tab: AdminTab;
  counts: Partial<Record<AdminTab, number>>;
  signOut: React.ReactNode;
}) {
  const router = useRouter();

  // On the app address "/" is the admin itself, so the website is the same
  // address without "app.".
  const [siteHref, setSiteHref] = useState("/");
  useEffect(() => {
    const { protocol, host } = window.location;
    if (host.startsWith("app.")) {
      setSiteHref(`${protocol}//${host.slice("app.".length)}/`);
    }
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.isContentEditable ||
          ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
      ) {
        return;
      }
      // Not while a pop-up form is open.
      if (document.querySelector("dialog[open]")) return;
      const item = ITEMS[Number(e.key) - 1];
      if (item) router.push(item.href);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);

  return (
    <>
      <aside className={styles.sidebar} aria-label="Admin">
        <div className={styles.brand}>
          <Logo size={36} />
          <span>
            <span className={styles.brandName}>JC Beauty</span>
            <span className={styles.brandSub}>Studio admin</span>
          </span>
        </div>
        <nav className={styles.sideList}>
          {ITEMS.map((item, i) => (
            <Link
              key={item.tab}
              href={item.href}
              className={`${styles.sideItem} ${
                tab === item.tab ? styles.sideActive : ""
              }`}
              aria-current={tab === item.tab ? "page" : undefined}
            >
              {item.icon}
              <span className={styles.sideLabel}>{item.label}</span>
              {!!counts[item.tab] && (
                <span className={styles.count}>{counts[item.tab]}</span>
              )}
              <kbd className={styles.key}>{i + 1}</kbd>
            </Link>
          ))}
        </nav>
        <div className={styles.sideFoot}>
          <a
            href={siteHref}
            className={styles.siteLink}
            target="_blank"
            rel="noopener"
          >
            View website
          </a>
          {signOut}
        </div>
      </aside>

      <nav className={styles.tabBar} aria-label="Admin">
        {ITEMS.filter((item) => !item.sidebarOnly).map((item) => (
          <Link
            key={item.tab}
            href={item.href}
            className={`${styles.barItem} ${
              tab === item.tab ? styles.barActive : ""
            }`}
            aria-current={tab === item.tab ? "page" : undefined}
          >
            <span className={styles.barIcon}>
              {item.icon}
              {/* Only what needs her attention gets a red badge. */}
              {item.tab === "pending" && !!counts.pending && (
                <span className={styles.badge}>{counts.pending}</span>
              )}
            </span>
            {item.label}
          </Link>
        ))}
      </nav>
    </>
  );
}
