"use client";

import { useState, useTransition, type CSSProperties } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTheme } from "next-themes";
import {
  DayPicker,
  type ChevronProps,
  type DateRange,
} from "@daypicker/react";
import "@daypicker/react/style.css";
import { dateKeyToLocalDate, localDateToKey } from "@/lib/billing";

const DAY_MONTH = { day: "numeric", month: "short" } as const;
const DAY_MONTH_YEAR = {
  day: "numeric",
  month: "short",
  year: "numeric",
} as const;

function formatRange(from?: Date, to?: Date): string {
  if (!from) return "Select a date range";
  if (!to) return `${from.toLocaleDateString("en-GB", DAY_MONTH)} – …`;
  if (from.getTime() === to.getTime()) {
    return from.toLocaleDateString("en-GB", DAY_MONTH_YEAR);
  }
  return `${from.toLocaleDateString("en-GB", DAY_MONTH)} – ${to.toLocaleDateString("en-GB", DAY_MONTH_YEAR)}`;
}

export function BillingRangePicker({
  fromKey,
  toKey,
}: {
  fromKey: string;
  toKey: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { resolvedTheme } = useTheme();
  const dark = resolvedTheme === "dark";

  const appliedRange: DateRange = {
    from: dateKeyToLocalDate(fromKey),
    to: dateKeyToLocalDate(toKey),
  };

  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<DateRange>(appliedRange);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const appliedLabel = formatRange(appliedRange.from, appliedRange.to);
  const displayLabel = open
    ? formatRange(selected.from, selected.to)
    : appliedLabel;

  function toggleOpen() {
    setError(null);
    setSelected(appliedRange);
    setOpen((v) => !v);
  }

  function cancel() {
    setSelected(appliedRange);
    setError(null);
    setOpen(false);
  }

  function apply() {
    if (!selected.from || !selected.to) {
      setError("Select a start and end date.");
      return;
    }

    const from = localDateToKey(selected.from);
    const to = localDateToKey(selected.to);
    if (from > to) {
      setError("End date must be on or after start date.");
      return;
    }

    setError(null);
    const params = new URLSearchParams(searchParams.toString());
    params.set("from", from);
    params.set("to", to);
    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`);
      setOpen(false);
    });
  }

  const calendarStyle = {
    "--rdp-accent-color": dark ? "#34d399" : "#059669",
    "--rdp-accent-background-color": dark ? "rgba(6, 78, 59, 0.45)" : "#ecfdf5",
    "--rdp-day-width": "2.5rem",
    "--rdp-day-height": "2.5rem",
    "--rdp-day_button-width": "2.375rem",
    "--rdp-day_button-height": "2.375rem",
    "--rdp-day_button-border-radius": "0.5rem",
    "--rdp-selected-border": "none",
    "--rdp-nav_button-width": "2rem",
    "--rdp-nav_button-height": "2rem",
    "--rdp-nav-height": "2.5rem",
    "--rdp-weekday-padding": "0.375rem 0",
    "--rdp-weekday-opacity": "1",
    "--rdp-outside-opacity": "0.4",
    "--rdp-today-color": dark ? "#34d399" : "#059669",
    "--rdp-range_start-color": "#ffffff",
    "--rdp-range_end-color": "#ffffff",
    "--rdp-range_start-date-background-color": "#059669",
    "--rdp-range_end-date-background-color": "#059669",
    "--rdp-range_middle-background-color": dark
      ? "rgba(6, 78, 59, 0.45)"
      : "#ecfdf5",
  } as CSSProperties;

  return (
    <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900">
      <button
        type="button"
        onClick={toggleOpen}
        aria-expanded={open}
        aria-controls={open ? "billing-calendar" : undefined}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-neutral-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-500 dark:hover:bg-neutral-800/50"
      >
        <span className="flex min-w-0 items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
            <CalendarIcon />
          </span>
          <span className="min-w-0">
            <span className="block text-[12px] uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
              Statement period
            </span>
            <span className="mt-0.5 block break-words text-sm font-medium">
              {displayLabel}
            </span>
          </span>
        </span>
        <ChevronDownIcon
          className={`h-5 w-5 shrink-0 text-neutral-400 transition-transform duration-200 dark:text-neutral-500 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div
          id="billing-calendar"
          className="border-t border-neutral-100 px-4 pb-4 pt-4 dark:border-neutral-800"
        >
          <DayPicker
            mode="range"
            selected={selected}
            onSelect={(next) => {
              setError(null);
              setSelected(next ?? { from: undefined, to: undefined });
            }}
            defaultMonth={appliedRange.from}
            numberOfMonths={1}
            navLayout="around"
            showOutsideDays
            fixedWeeks
            resetOnSelect
            weekStartsOn={0}
            components={{ Chevron: CalendarChevron }}
            className="w-full"
            style={calendarStyle}
            styles={{
              month_caption: { fontSize: "0.875rem", fontWeight: 500 },
            }}
            modifiersStyles={{
              selected: { fontSize: "0.875rem" },
            }}
            classNames={{
              months: "rdp-months mx-auto",
              weekday: "rdp-weekday text-neutral-500 dark:text-neutral-400",
            }}
          />

          <div className="mt-3 rounded-lg bg-neutral-50 px-3 py-2 text-xs text-neutral-600 dark:bg-neutral-800/50 dark:text-neutral-300">
            {selected.from && selected.to
              ? formatRange(selected.from, selected.to)
              : selected.from
                ? `${formatRange(selected.from)} – select end date`
                : "Select a start date"}
          </div>

          {error && (
            <p
              role="alert"
              className="mt-2 text-xs text-red-600 dark:text-red-400"
            >
              {error}
            </p>
          )}

          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={cancel}
              className="flex-1 rounded-lg border border-neutral-300 px-4 py-2.5 text-sm font-medium text-neutral-700 transition hover:bg-neutral-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800 dark:focus-visible:ring-offset-neutral-900"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={apply}
              disabled={isPending}
              className="flex-1 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 disabled:opacity-60 dark:focus-visible:ring-offset-neutral-900"
            >
              {isPending ? "Applying…" : "Apply range"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function CalendarChevron({
  orientation,
  size = 16,
  className,
}: ChevronProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      <path d={orientation === "right" ? "m9 18 6-6-6-6" : "m15 18-6-6 6-6"} />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </svg>
  );
}

function ChevronDownIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}