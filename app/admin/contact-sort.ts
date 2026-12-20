/**
 * The ways the contact list can be ordered. Shared by the list and the
 * page, which reads her last choice from a cookie.
 */

type Sortable = { name: string; created_at: string; lastVisit: string | null };

/* ── Sorting ─────────────────────────────────────────────── */

const byText = (a: string, b: string) =>
  a.localeCompare(b, "en", { sensitivity: "base" });

/** "Priya K. Sandhu" → "Priya"; one-word names sort on that word. */
const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? "";
const lastName = (name: string) => {
  const parts = name.trim().split(/\s+/);
  return parts[parts.length - 1] ?? "";
};

export const SORTS = {
  first: {
    label: "First name",
    compare: (a: Sortable, b: Sortable) =>
      byText(firstName(a.name), firstName(b.name)) || byText(lastName(a.name), lastName(b.name)),
  },
  last: {
    label: "Last name",
    compare: (a: Sortable, b: Sortable) =>
      byText(lastName(a.name), lastName(b.name)) || byText(firstName(a.name), firstName(b.name)),
  },
  newest: {
    label: "Newest first",
    compare: (a: Sortable, b: Sortable) => b.created_at.localeCompare(a.created_at),
  },
  oldest: {
    label: "Oldest first",
    compare: (a: Sortable, b: Sortable) => a.created_at.localeCompare(b.created_at),
  },
  recent: {
    label: "Latest appointment",
    // Their latest appointment, coming up or past. None at all goes last.
    compare: (a: Sortable, b: Sortable) =>
      (b.lastVisit ?? "").localeCompare(a.lastVisit ?? "") || byText(a.name, b.name),
  },
} as const;

export type SortKey = keyof typeof SORTS;

/** Remembers her choice on this device, read back by the page. */
export const SORT_COOKIE = "jc_contact_sort";

export function isSortKey(value: string | undefined): value is SortKey {
  return Boolean(value && value in SORTS);
}

