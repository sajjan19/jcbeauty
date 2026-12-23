"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useEffect } from "react";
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
  | "services"
  | "deposits"
  | "messages"
  | "profile"
  | "gallery"
  | "more";

type Group = "Business" | "Schedule" | "Website";

type Item = {
  tab: AdminTab;
  label: string;
  href: string;
  icon: React.ReactNode;
  /** Under More on a phone, whose bottom bar holds five. */
  group?: Group;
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
    tab: "insights",
    label: "Insights",
    href: "/admin?tab=insights",
    group: "Business",
    icon: svg(<path d="M4 20V10M10 20V4M16 20v-7M21 20H3" />),
  },
  {
    tab: "offers",
    label: "Offers",
    href: "/admin?tab=offers",
    group: "Business",
    icon: svg(
      <>
        <path d="M3.5 12.5V4.5a1 1 0 0 1 1-1h8l8 8a1.5 1.5 0 0 1 0 2.1l-6.9 6.9a1.5 1.5 0 0 1-2.1 0z" />
        <circle cx="8" cy="8" r="1.5" />
      </>,
    ),
  },
  {
    tab: "services",
    label: "Services & prices",
    href: "/admin?tab=services",
    group: "Business",
    icon: svg(
      <>
        <path d="M6 3.5h12v17l-3-2-3 2-3-2-3 2z" />
        <path d="M9 8.5h6M9 12.5h6" />
      </>,
    ),
  },
  {
    tab: "deposits",
    label: "Deposits",
    href: "/admin?tab=deposits",
    group: "Business",
    icon: svg(
      <>
        <rect x="3" y="6" width="18" height="12" rx="2" />
        <circle cx="12" cy="12" r="2.5" />
        <path d="M6.5 12h.01M17.5 12h.01" />
      </>,
    ),
  },
  {
    tab: "messages",
    label: "Messages",
    href: "/admin?tab=messages",
    group: "Business",
    icon: svg(
      <>
        <rect x="3.5" y="6" width="17" height="12.5" rx="2" />
        <path d="m4 7.5 8 6 8-6" />
      </>,
    ),
  },
  {
    tab: "history",
    label: "History",
    href: "/admin?tab=history",
    group: "Schedule",
    icon: svg(
      <>
        <path d="M4 12a8 8 0 1 0 2.6-5.9L4 8.5" />
        <path d="M4 4.5v4h4M12 8v4.5l3 1.8" />
      </>,
    ),
  },
  {
    tab: "timeoff",
    label: "Time off",
    href: "/admin?tab=timeoff",
    group: "Schedule",
    icon: svg(
      <>
        <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
        <path d="M3.5 9.5h17M8 3v4M16 3v4M9.5 13l5 5M14.5 13l-5 5" />
      </>,
    ),
  },
  {
    tab: "cancelled",
    label: "Cancelled",
    href: "/admin?tab=cancelled",
    group: "Schedule",
    icon: svg(
      <>
        <circle cx="12" cy="12" r="8.5" />
        <path d="M9 9l6 6M15 9l-6 6" />
      </>,
    ),
  },
  {
    tab: "sync",
    label: "Phone calendar",
    href: "/admin?tab=sync",
    group: "Schedule",
    icon: svg(
      <>
        <rect x="7" y="3" width="10" height="18" rx="2" />
        <path d="M11 18h2" />
      </>,
    ),
  },
  {
    tab: "profile",
    label: "Profile",
    href: "/admin?tab=profile",
    group: "Website",
    icon: svg(
      <>
        <rect x="3.5" y="4.5" width="17" height="15" rx="2" />
        <circle cx="9" cy="10.5" r="2" />
        <path d="M5.8 16c.5-1.6 1.7-2.4 3.2-2.4s2.7.8 3.2 2.4M15 10h3M15 13.5h3" />
      </>,
    ),
  },
  {
    tab: "gallery",
    label: "Gallery",
    href: "/admin?tab=gallery",
    group: "Website",
    icon: svg(
      <>
        <rect x="3.5" y="4.5" width="17" height="15" rx="2" />
        <circle cx="8.5" cy="9.5" r="1.5" />
        <path d="m4 17 5-4.5 3.5 3 3-2.5 4.5 4" />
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

/** How the rest is grouped, under More and in the sidebar. */
const GROUPS: Group[] = ["Business", "Schedule", "Website"];

/** Whether a tab is reached through More on a phone. */
const isInMore = (tab: AdminTab) =>
  tab === "more" || ITEMS.some((item) => item.tab === tab && item.group);

/** The More page: the rest of the admin as one list. */
export function MoreMenu({
  counts,
  signOut,
}: {
  counts: Partial<Record<AdminTab, number>>;
  signOut: React.ReactNode;
}) {
  return (
    <div className={styles.more}>
      {GROUPS.map((group) => (
        <section key={group}>
          <h2 className={styles.moreHeading}>{group}</h2>
          <ul className={styles.moreList}>
            {ITEMS.filter((item) => item.group === group).map((item) => (
              <li key={item.tab}>
                <Link href={item.href} className={styles.moreItem}>
                  {item.icon}
                  <span className={styles.sideLabel}>{item.label}</span>
                  {!!counts[item.tab] && (
                    <span className={styles.moreCount}>{counts[item.tab]}</span>
                  )}
                  <Chevron />
                </Link>
              </li>
            ))}
            {group === "Website" && (
              <li>
                <a href="/" className={styles.moreItem} target="_blank" rel="noopener">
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
            )}
          </ul>
        </section>
      ))}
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
      if (document.querySelector("dialog[open], [role=dialog]")) return;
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
            <Fragment key={item.tab}>
              {item.group && item.group !== ITEMS[i - 1].group && (
                <p className={styles.sideGroup}>{item.group}</p>
              )}
              <Link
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
            </Fragment>
          ))}
        </nav>
        <div className={styles.sideFoot}>
          <a
            href="/"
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
        {[...ITEMS.filter((item) => !item.group), MORE].map((item) => (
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
