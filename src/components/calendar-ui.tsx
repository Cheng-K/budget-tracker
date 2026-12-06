"use client";

import type { CSSProperties } from "react";
import type { ChevronProps } from "@daypicker/react";
import { useTheme } from "next-themes";

/** Emerald DayPicker tokens shared by the Billing range and transaction date pickers. */
export function useCalendarStyle(): CSSProperties {
  const { resolvedTheme } = useTheme();
  const dark = resolvedTheme === "dark";

  return {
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
}

export function CalendarChevron({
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

export function CalendarIcon() {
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

export function ChevronDownIcon({ className }: { className?: string }) {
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