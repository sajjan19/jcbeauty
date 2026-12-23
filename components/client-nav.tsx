"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment, useEffect, useState } from "react";
import { signOut } from "@/app/account/actions";
import { UNDER_MORE } from "@/lib/app-address";
import { ACCOUNT_MENU, icon, MENU, PERSON, REFER } from "./client-menu";
import { CLIENT_CHANGED } from "./client-nav-refresh";
import { Logo } from "./logo";
import styles from "./client-nav.module.css";

const TABS: { href: string; label: string; icon: React.ReactNode; also?: string[] }[] = [
  {
    href: "/account",
    label: "Home",
    icon: icon(<path d="M4 10.5 12 4l8 6.5V20h-5.5v-5.5h-5V20H4z" />),
  },
  {
    href: "/services",
    label: "Services",
    icon: icon(<path d="M9 6.5h11M9 12h11M9 17.5h11M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01" />),
  },
  {
    href: "/book",
    label: "Book",
    icon: icon(
      <>
        <rect x="3.5" y="5" width="17" height="15.5" rx="2" />
        <path d="M3.5 9.5h17M8 3v4M16 3v4M12 12.5v5M9.5 15h5" />
      </>,
    ),
  },
  {
    href: "/account/visits",
    label: "Visits",
    icon: icon(
      <>
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 7v5l3.5 2" />
      </>,
    ),
    // Moving or cancelling one.
    also: ["/account/change"],
  },
  {
    href: "/account/more",
    label: "More",
    icon: icon(<path d="M5.5 12h.01M12 12h.01M18.5 12h.01" strokeWidth="2.6" />),
    also: UNDER_MORE,
  },
];

type Who = { signedIn: boolean; name: string; refer: boolean };

/** Who is signed in on this device, or null until it's known. */
function useWho(pathname: string): Who | null {
  const [who, setWho] = useState<Who | null>(null);
  useEffect(() => {
    // The website doesn't show this, so it doesn't ask.
    if (!("app" in document.documentElement.dataset)) return;
    if (pathname.startsWith("/admin")) return;
    let latest = 0;
    const ask = async () => {
      const mine = ++latest;
      try {
        const res = await fetch("/account/me", { cache: "no-store" });
        if (!res.ok) return;
        const next: Who = await res.json();
        if (mine === latest) setWho(next);
      } catch {
        // Offline: keep what's showing.
      }
    };
    ask();
    window.addEventListener(CLIENT_CHANGED, ask);
    return () => {
      latest = -1;
      window.removeEventListener(CLIENT_CHANGED, ask);
    };
  }, [pathname]);
  return who;
}

/**
 * The clients' app navigation: a sidebar on a computer, a tab bar along the
 * bottom on a phone, like the admin's. Only shows in the app (html[data-app],
 * set in app/layout.tsx), so the website itself is unchanged.
 */
export function ClientNav() {
  const pathname = usePathname();
  const who = useWho(pathname);
  // Two of the sidebar's links go to parts of a page: the one last clicked is
  // the one marked, for as long as that page is open.
  const [clicked, setClicked] = useState("");
  const link = (tab: (typeof TABS)[number], className: string, active: string) => {
    const under = (path: string) => pathname === path || pathname.startsWith(`${path}/`);
    // The account's other pages have tabs of their own.
    const here =
      pathname === tab.href || (tab.href !== "/account" && [tab.href, ...(tab.also ?? [])].some(under));
    return {
      href: tab.href,
      className: `${className} ${here ? active : ""}`,
      "aria-current":
        pathname === tab.href ? ("page" as const) : here ? ("true" as const) : undefined,
    };
  };

  const side = [
    ...MENU,
    // Last, so nothing else moves when it's known who is signed in.
    ...(who?.signedIn
      ? [{ title: "Account", items: [...ACCOUNT_MENU, ...(who.refer ? [REFER] : [])] }]
      : []),
  ];
  const sideHere = (href: string) =>
    href.split("#")[0] === pathname &&
    (clicked.split("#")[0] === pathname ? clicked === href : !href.includes("#"));

  // Japman's admin has a menu of its own.
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return null;

  return (
    <>
      <aside className={`site-chrome ${styles.sidebar}`}>
        <div className={styles.brand}>
          <Logo size={36} />
          <span className={styles.brandName}>JC Beauty</span>
        </div>
        {/* Always the same height, so nothing moves when the name arrives. */}
        <div className={styles.who}>
          {who && (
            <Link
              href={who.signedIn ? "/account/details" : "/account"}
              className={styles.whoLink}
            >
              <span className={styles.whoInitial} aria-hidden="true">
                {who.name ? who.name.trim().charAt(0).toUpperCase() : PERSON}
              </span>
              <span className={styles.whoName}>
                {who.signedIn ? who.name || "Your account" : "Sign in"}
              </span>
            </Link>
          )}
        </div>
        <nav className={styles.sideList} aria-label="App">
          {TABS.filter((tab) => tab.label !== "More").map((tab) => (
            <Link key={tab.href} {...link(tab, styles.sideItem, styles.sideActive)}>
              {tab.icon}
              {tab.label}
            </Link>
          ))}
          {side.map((group) => (
            <Fragment key={group.title}>
              <p className={styles.sideGroup}>{group.title}</p>
              {group.items.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setClicked(item.href)}
                  className={`${styles.sideItem} ${sideHere(item.href) ? styles.sideActive : ""}`}
                  aria-current={sideHere(item.href) ? "page" : undefined}
                >
                  {item.icon}
                  {item.label}
                </Link>
              ))}
            </Fragment>
          ))}
        </nav>
        {who?.signedIn && (
          <form action={signOut} className={styles.sideFoot}>
            <button type="submit" className="btn btn-outline btn-sm">
              Sign out
            </button>
          </form>
        )}
      </aside>

      <nav className={`site-chrome ${styles.bar}`} aria-label="App">
        {TABS.map((tab) => (
          <Link key={tab.href} {...link(tab, styles.item, styles.active)}>
            {tab.icon}
            {tab.label}
          </Link>
        ))}
      </nav>
    </>
  );
}
