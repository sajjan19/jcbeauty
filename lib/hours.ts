import "server-only";

import { db } from "./db";
import { dayNames, hours as defaultHours, type DayHours } from "./content";

/**
 * Japman's regular weekly hours, as she set them in the admin.
 *
 * Saved as one JSON row in `settings`. Until she saves any, or if the row
 * can't be read (as during a build, which has no copy of the live
 * database), the hours in content.ts apply.
 */

export type WeeklyHours = Record<number, DayHours>;

const KEY = "weekly_hours";

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** A day's hours, or null when it isn't a valid open/close pair. */
function cleanDay(value: unknown): DayHours | undefined {
  if (value === null) return null;
  if (
    typeof value === "object" &&
    value !== null &&
    "open" in value &&
    "close" in value &&
    typeof value.open === "string" &&
    typeof value.close === "string" &&
    TIME.test(value.open) &&
    TIME.test(value.close) &&
    value.open < value.close
  ) {
    return { open: value.open, close: value.close };
  }
  return undefined;
}

export function getHours(): WeeklyHours {
  try {
    const row = db
      .prepare("SELECT value FROM settings WHERE key = ?")
      .get(KEY) as { value: string } | undefined;
    if (!row) return defaultHours;

    const saved = JSON.parse(row.value) as Record<string, unknown>;
    const result: WeeklyHours = {};
    for (let day = 0; day < 7; day++) {
      const clean = cleanDay(saved[day]);
      result[day] = clean === undefined ? defaultHours[day] : clean;
    }
    return result;
  } catch {
    return defaultHours;
  }
}

/**
 * The week with days in a row that share the same hours put together:
 * "Every day", or "Sun", "Mon to Fri", "Sat". Day names are only written in
 * full when no days are grouped, so a row always fits on one line.
 */
export function groupedHours(): { label: string; hours: DayHours }[] {
  const week = getHours();
  const runs: { from: number; to: number; hours: DayHours }[] = [];
  for (let day = 0; day < 7; day++) {
    const hours = week[day];
    const last = runs[runs.length - 1];
    if (
      last &&
      last.hours?.open === hours?.open &&
      last.hours?.close === hours?.close
    ) {
      last.to = day;
    } else {
      runs.push({ from: day, to: day, hours });
    }
  }
  const grouped = runs.length < 7;
  const name = (day: number) =>
    grouped ? dayNames[day].slice(0, 3) : dayNames[day];
  return runs.map(({ from, to, hours }) => ({
    label:
      from === 0 && to === 6
        ? "Every day"
        : from === to
          ? name(from)
          : `${name(from)} ${to - from === 1 ? "and" : "to"} ${name(to)}`,
    hours,
  }));
}

export function saveHours(hours: WeeklyHours): void {
  db.prepare(
    `INSERT INTO settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
  ).run(KEY, JSON.stringify(hours));
}
