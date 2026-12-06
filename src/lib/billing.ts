import { billingRangeSchema } from "@/lib/validation";

export { dateKeyToLocalDate, localDateToKey } from "@/lib/dates";

export interface BillingRange {
  from: Date;
  to: Date;
  fromKey: string;
  toKey: string;
  label: string;
}

/** Cookie value is "YYYY-MM-DD:YYYY-MM-DD"; anything else is ignored. */
export function parseSavedBillingRange(
  value?: string | null
): { from: string; to: string } | null {
  const [from, to, extra] = value?.split(":") ?? [];
  if (!from || !to || extra !== undefined) return null;

  const parsed = billingRangeSchema.safeParse({ from, to });
  return parsed.success ? parsed.data : null;
}

const DAY_MONTH = { day: "numeric", month: "short", timeZone: "UTC" } as const;
const DAY_MONTH_YEAR = {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
} as const;

function toKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function labelFor(from: Date, to: Date): string {
  if (from.getTime() === to.getTime()) {
    return from.toLocaleDateString("en-GB", DAY_MONTH_YEAR);
  }
  if (from.getUTCFullYear() === to.getUTCFullYear()) {
    return `${from.toLocaleDateString("en-GB", DAY_MONTH)} – ${to.toLocaleDateString("en-GB", DAY_MONTH_YEAR)}`;
  }
  return `${from.toLocaleDateString("en-GB", DAY_MONTH_YEAR)} – ${to.toLocaleDateString("en-GB", DAY_MONTH_YEAR)}`;
}

function build(from: Date, to: Date): BillingRange {
  return { from, to, fromKey: toKey(from), toKey: toKey(to), label: labelFor(from, to) };
}

/** Full current UTC month, matching the app's date-only transaction column. */
export function defaultBillingRange(now: Date = new Date()): BillingRange {
  const from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const to = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0));
  return build(from, to);
}

/** Parse "YYYY-MM-DD" params; any invalid or reversed range falls back to the default month. */
export function resolveBillingRange(
  from?: string | null,
  to?: string | null,
  now: Date = new Date()
): BillingRange {
  if (!from || !to) return defaultBillingRange(now);

  const parsed = billingRangeSchema.safeParse({ from, to });
  if (!parsed.success) return defaultBillingRange(now);

  return build(
    new Date(`${parsed.data.from}T00:00:00Z`),
    new Date(`${parsed.data.to}T00:00:00Z`)
  );
}

