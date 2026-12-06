const DAY_MONTH_YEAR = {
  day: "numeric",
  month: "short",
  year: "numeric",
} as const;

/**
 * Parse a "YYYY-MM-DD" key into a local Date at midnight. The calendar UI
 * works in local calendar dates, so formatting back with local getters avoids
 * the UTC shift that `new Date("YYYY-MM-DD")` gets in non-UTC timezones.
 */
export function dateKeyToLocalDate(key: string): Date {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

/** Format a local Date as a "YYYY-MM-DD" key. */
export function localDateToKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** Human label for a date key, e.g. "6 Dec 2026". */
export function formatDateLabel(key: string): string {
  return dateKeyToLocalDate(key).toLocaleDateString("en-GB", DAY_MONTH_YEAR);
}