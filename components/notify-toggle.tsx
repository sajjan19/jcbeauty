"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  removePushSubscriptionAction,
  savePushSubscriptionAction,
} from "@/app/account/actions";
import styles from "./install-app.module.css";

/**
 * "Turn on notifications", on the client's account page.
 *
 * iPhones only allow notifications from the home-screen app (iOS 16.4 and
 * later), and only ask after a tap, so this stays hidden in Safari itself
 * and the question comes from the button. Android and computers work in
 * the browser too.
 */

type State = "checking" | "off" | "on" | "denied" | "working" | "failed";

const noSubscribe = () => () => {};
const readSupported = () =>
  "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

/** The site's public key, from base64url to the bytes the phone wants. */
function keyBytes(key: string): Uint8Array<ArrayBuffer> {
  const base64 = (key + "=".repeat((4 - (key.length % 4)) % 4))
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  const raw = atob(base64);
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

async function registration(): Promise<ServiceWorkerRegistration> {
  const existing = await navigator.serviceWorker.getRegistration("/");
  if (!existing) {
    await navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" });
  }
  return navigator.serviceWorker.ready;
}

export function NotifyToggle({ publicKey }: { publicKey: string }) {
  const supported = useSyncExternalStore(noSubscribe, readSupported, () => false);
  const [state, setState] = useState<State>("checking");
  // Ready before the tap, so the tap can go straight to the question.
  const reg = useRef<ServiceWorkerRegistration | null>(null);

  // Already on? Then make sure it's linked to whoever is signed in now.
  useEffect(() => {
    if (!supported) return;
    let cancelled = false;
    (async () => {
      const next: State =
        Notification.permission === "denied"
          ? "denied"
          : await (async () => {
              reg.current = await registration();
              const sub = await reg.current.pushManager.getSubscription();
              if (!sub || Notification.permission !== "granted") return "off";
              await savePushSubscriptionAction(sub.toJSON());
              return "on";
            })();
      if (!cancelled) setState(next);
    })().catch(() => !cancelled && setState("off"));
    return () => {
      cancelled = true;
    };
  }, [supported]);

  if (!supported || !publicKey || state === "checking") return null;

  async function turnOn() {
    setState("working");
    try {
      // Straight from the tap, with nothing awaited first: iPhone refuses
      // the question otherwise. Subscribing asks it.
      const ready = reg.current ?? (await registration());
      const sub = await ready.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: keyBytes(publicKey),
      });
      const saved = await savePushSubscriptionAction(sub.toJSON());
      setState(saved.ok ? "on" : "failed");
    } catch {
      setState(Notification.permission === "denied" ? "denied" : "failed");
    }
  }

  async function turnOff() {
    setState("working");
    try {
      const reg = await navigator.serviceWorker.getRegistration("/");
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await removePushSubscriptionAction(sub.endpoint);
        await sub.unsubscribe();
      }
      setState("off");
    } catch {
      setState("on");
    }
  }

  return (
    <aside className={styles.card} aria-live="polite">
      <span className={styles.bell} aria-hidden="true">
        <BellIcon />
      </span>
      <div className={styles.body}>
        {state === "on" ? (
          <>
            <p className={styles.title}>Notifications are on</p>
            <p className={styles.text}>
              You’ll hear when Japman confirms your appointment, the day before,
              and when it’s time for a touch-up.
            </p>
            <button type="button" className={styles.textButton} onClick={turnOff}>
              Turn off
            </button>
          </>
        ) : state === "denied" ? (
          <>
            <p className={styles.title}>Notifications are off</p>
            <p className={styles.text}>
              {/iPhone|iPad/.test(navigator.userAgent) ? (
                <>
                  To turn them on, open <strong>Settings</strong>, then{" "}
                  <strong>Notifications</strong>, then <strong>JC Beauty</strong>.
                </>
              ) : (
                "To turn them on, allow notifications for this site in your browser’s settings."
              )}
            </p>
          </>
        ) : (
          <>
            <p className={styles.title}>Get notified</p>
            <p className={styles.text}>
              When Japman confirms your appointment, the day before, and when
              it’s time for a touch-up.
            </p>
            {state === "failed" && (
              <p className={styles.error}>Notifications couldn’t be turned on. Try again.</p>
            )}
            <button
              type="button"
              className="btn btn-sm"
              onClick={turnOn}
              disabled={state === "working"}
            >
              {state === "working" ? "Turning on…" : "Turn on notifications"}
            </button>
          </>
        )}
      </div>
    </aside>
  );
}

function BellIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 9a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4S6 14 6 9" />
      <path d="M10.3 19a1.9 1.9 0 0 0 3.4 0" />
    </svg>
  );
}
