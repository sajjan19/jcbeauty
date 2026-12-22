"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import styles from "./install-app.module.css";

/**
 * "Add to your home screen" for clients, on their account page.
 *
 * - iPhone and iPad: Safari never offers to install a site, so this shows
 *   the steps (Share, then Add to Home Screen).
 * - Android: Chrome lets the page ask, so this is a single Install button.
 * - Hidden on computers, once it's installed (opened from the home
 *   screen), and for good once they tap "Not now".
 */

const DISMISSED = "jc_install_dismissed";

type Platform = "installed" | "ios" | "android" | "other";

/** Chrome's install prompt, which it only hands over through an event. */
type InstallPrompt = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

function readPlatform(): Platform {
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (standalone) return "installed";

  const ua = navigator.userAgent;
  // iPadOS reports itself as a Mac, but a Mac has no touch screen.
  const ios =
    /iPhone|iPad|iPod/.test(ua) ||
    (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if (ios) return "ios";
  if (/Android/.test(ua)) return "android";
  return "other";
}

const noSubscribe = () => () => {};

function readDismissed(): boolean {
  try {
    return localStorage.getItem(DISMISSED) === "1";
  } catch {
    return false;
  }
}

export function InstallApp() {
  // Read on the phone itself; the server renders nothing.
  const platform = useSyncExternalStore<Platform | null>(
    noSubscribe,
    readPlatform,
    () => null,
  );
  const storedDismissed = useSyncExternalStore(noSubscribe, readDismissed, () => true);
  const [dismissed, setDismissed] = useState(false);
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault(); // keep Chrome's own banner away; the button asks
      setPrompt(e as InstallPrompt);
    };
    const onInstalled = () => setDismissed(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (dismissed || storedDismissed || !platform) return null;
  if (platform === "installed" || platform === "other") return null;
  // Android without Chrome's prompt (another browser, or already installed).
  if (platform === "android" && !prompt) return null;

  function notNow() {
    try {
      localStorage.setItem(DISMISSED, "1");
    } catch {
      /* private browsing: it just comes back next time */
    }
    setDismissed(true);
  }

  async function install() {
    if (!prompt) return;
    await prompt.prompt();
    const { outcome } = await prompt.userChoice;
    setPrompt(null);
    if (outcome === "accepted") setDismissed(true);
  }

  return (
    <aside className={styles.card} aria-label="Add to your home screen">
      <img
        src="/icons/site-180.png"
        alt=""
        width={52}
        height={52}
        className={styles.icon}
      />
      <div className={styles.body}>
        <p className={styles.title}>Add JC Beauty to your home screen</p>
        {platform === "ios" ? (
          <ol className={styles.steps}>
            <li>
              Tap <ShareIcon /> <strong>Share</strong>
              <span className={styles.aside}> (in the ••• menu if you don&apos;t see it)</span>
            </li>
            <li>
              Choose <strong>Add to Home Screen</strong>
              <span className={styles.aside}> (under View More if it&apos;s not listed)</span>
            </li>
            <li>
              Tap <strong>Add</strong>
            </li>
            <li>Open it from there to turn on appointment notifications</li>
          </ol>
        ) : (
          <p className={styles.text}>
            Open your loyalty card and book in one tap, like an app.
          </p>
        )}
        <div className={styles.actions}>
          {platform === "android" && (
            <button type="button" className="btn btn-sm" onClick={install}>
              Install
            </button>
          )}
          <button type="button" className={styles.notNow} onClick={notNow}>
            Not now
          </button>
        </div>
      </div>
    </aside>
  );
}

/** Safari's Share symbol: a box with an arrow coming out of the top. */
function ShareIcon() {
  return (
    <svg
      className={styles.share}
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 3v12M8 7l4-4 4 4" />
      <path d="M8 10.5H6.5a1.5 1.5 0 0 0-1.5 1.5v7a1.5 1.5 0 0 0 1.5 1.5h11a1.5 1.5 0 0 0 1.5-1.5v-7a1.5 1.5 0 0 0-1.5-1.5H16" />
    </svg>
  );
}
