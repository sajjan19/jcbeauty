import "server-only";

import { db } from "./db";
import { hours as defaultHours, type DayHours } from "./content";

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

export function saveHours(hours: WeeklyHours): void {
  db.prepare(
    `INSERT INTO settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
  ).run(KEY, JSON.stringify(hours));
}
