"use client";

import { useSyncExternalStore } from "react";
import { nowInSeconds } from "@/lib/time";

/** Every second, and at once when the page is opened again. */
function subscribe(update: () => void) {
  const timer = setInterval(update, 1000);
  document.addEventListener("visibilitychange", update);
  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", update);
  };
}

/**
 * The time now in seconds, ticking. `initial` is the time the server drew the
 * page at, so the first draw matches it.
 */
export const useNow = (initial: number) =>
  useSyncExternalStore(subscribe, nowInSeconds, () => initial);

/** Seconds as days, hours, minutes and seconds; no days once there are none. */
export function TimeLeft({
  seconds,
  className,
  countClass,
}: {
  seconds: number;
  className: string;
  countClass: string;
}) {
  const days = Math.floor(seconds / 86_400);
  const units: [number, string][] = [
    [Math.floor(seconds / 3600) % 24, "hours"],
    [Math.floor(seconds / 60) % 60, "min"],
    [seconds % 60, "sec"],
  ];
  if (days > 0) units.unshift([days, days === 1 ? "day" : "days"]);

  return (
    <div className={className} aria-hidden="true">
      {units.map(([value, unit]) => (
        <span key={unit}>
          <span className={countClass}>
            {unit.startsWith("day") ? value : String(value).padStart(2, "0")}
          </span>
          {unit}
        </span>
      ))}
    </div>
  );
}
