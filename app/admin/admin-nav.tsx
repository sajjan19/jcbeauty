"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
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
  | "offers"
  | "history"
  | "sync"
  | "more";

type Item = {
  tab: AdminTab;
  label: string;
  href: string;
  icon: React.ReactNode;
  /** Under More on a phone, whose bottom bar holds five. */
  inMore?: boolean;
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
    inMore: true,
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
    inMore: true,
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
    inMore: true,
    icon: svg(<path d="M4 20V10M10 20V4M16 20v-7M21 20H3" />),
  },
  {
    tab: "offers",
    label: "Offers",
    href: "/admin?tab=offers",
    inMore: true,
    icon: svg(
      <>
        <path d="M3.5 12.5V4.5a1 1 0 0 1 1-1h8l8 8a1.5 1.5 0 0 1 0 2.1l-6.9 6.9a1.5 1.5 0 0 1-2.1 0z" />
        <circle cx="8" cy="8" r="1.5" />
      </>,
    ),
  },
  {
    tab: "history",
    label: "History",
    href: "/admin?tab=history",
    inMore: true,
    icon: svg(
      <>
        <path d="M4 12a8 8 0 1 0 2.6-5.9L4 8.5" />
        <path d="M4 4.5v4h4M12 8v4.5l3 1.8" />
      </>,
    ),
  },
  {
    tab: "sync",
    label: "Phone calendar",
    href: "/admin?tab=sync",
    inMore: true,
    icon: svg(
      <>
        <rect x="7" y="3" width="10" height="18" rx="2" />
        <path d="M11 18h2" />
      </>,
    ),
  },
];

/** The phone's fifth button: everything that isn't in the bar itself. */
const MORE: Item = {
  tab: "more",
  label: "More",
  href: "/admin?tab=more",
  icon: svg(
    <>
      <circle cx="5.5" cy="12" r="1.25" />
      <circle cx="12" cy="12" r="1.25" />
      <circle cx="18.5" cy="12" r="1.25" />
    </>,
  ),
};

/** The order they're listed in under More: most used first. */
const MORE_ORDER: AdminTab[] = ["history", "timeoff", "insights", "offers", "cancelled", "sync"];

/** Whether a tab is reached through More on a phone. */
const isInMore = (tab: AdminTab) => tab === "more" || MORE_ORDER.includes(tab);

/**
 * On the app address "/" is the admin itself, so the website is the same
 * address without "app.".
 */
function useSiteHref(): string {
  return useSyncExternalStore(subscribeNever, siteAddress, () => "/");
}

/** The address can't change while the page is open. */
const subscribeNever = () => () => {};

function siteAddress(): string {
  const { protocol, host } = window.location;
  return host.startsWith("app.") ? `${protocol}//${host.slice("app.".length)}/` : "/";
}

/** The More page: the rest of the admin as one list. */
export function MoreMenu({
  counts,
  signOut,
}: {
  counts: Partial<Record<AdminTab, number>>;
  signOut: React.ReactNode;
}) {
  const siteHref = useSiteHref();
  return (
    <div className={styles.more}>
      <ul className={styles.moreList}>
        {MORE_ORDER.map((tab) => {
          const item = ITEMS.find((x) => x.tab === tab)!;
          return (
            <li key={tab}>
              <Link href={item.href} className={styles.moreItem}>
                {item.icon}
                <span className={styles.sideLabel}>{item.label}</span>
                {!!counts[tab] && <span className={styles.moreCount}>{counts[tab]}</span>}
                <Chevron />
              </Link>
            </li>
          );
        })}
      </ul>
      <ul className={styles.moreList}>
        <li>
          <a href={siteHref} className={styles.moreItem} target="_blank" rel="noopener">
            {svg(
              <>
                <circle cx="12" cy="12" r="8.5" />
                <path d="M3.5 12h17M12 3.5c2.5 2.4 3.7 5.2 3.7 8.5s-1.2 6.1-3.7 8.5c-2.5-2.4-3.7-5.2-3.7-8.5s1.2-6.1 3.7-8.5z" />
              </>,
            )}
            <span className={styles.sideLabel}>View website</span>
            <Chevron />
          </a>
        </li>
      </ul>
      {signOut}
    </div>
  );
}

const Chevron = () => (
  <svg
    className={styles.chevron}
    viewBox="0 0 24 24"
    width="18"
    height="18"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="m9 6 6 6-6 6" />
  </svg>
);


/**
 * The admin app's navigation: a sidebar on a Mac (or any wide screen) and
 * an iPhone-style tab bar along the bottom on a phone. On a keyboard, the
 * number keys 1 to 9 jump between sections.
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

  const siteHref = useSiteHref();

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
                <span
                  className={`${styles.count} ${item.tab === "pending" ? styles.countDue : ""}`}
                >
                  {counts[item.tab]}
                </span>
              )}
              {i < 9 && <kbd className={styles.key}>{i + 1}</kbd>}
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
        {[...ITEMS.filter((item) => !item.inMore), MORE].map((item) => (
          <Link
            key={item.tab}
            href={item.href}
            className={`${styles.barItem} ${
              tab === item.tab || (item === MORE && isInMore(tab)) ? styles.barActive : ""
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
