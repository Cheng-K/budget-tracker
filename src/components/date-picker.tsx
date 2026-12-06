"use client";

import { useEffect, useRef, useState } from "react";
import { DayPicker } from "@daypicker/react";
import "@daypicker/react/style.css";
import { dateKeyToLocalDate, formatDateLabel, localDateToKey } from "@/lib/dates";
import {
  CalendarChevron,
  CalendarIcon,
  ChevronDownIcon,
  useCalendarStyle,
} from "@/components/calendar-ui";

interface DatePickerProps {
  id: string;
  name: string;
  label: string;
  /** Initial date as a "YYYY-MM-DD" key. */
  defaultValue: string;
}

export function DatePicker({ id, name, label, defaultValue }: DatePickerProps) {
  const [dateKey, setDateKey] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const calendarRef = useRef<HTMLDivElement>(null);
  const calendarStyle = useCalendarStyle();

  const labelId = `${id}-label`;
  const valueId = `${id}-value`;
  const calendarId = `${id}-calendar`;

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: PointerEvent) {
      const target = event.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        calendarRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpen(false);
      triggerRef.current?.focus();
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function select(day: Date | undefined) {
    if (!day) return;
    setDateKey(localDateToKey(day));
    setOpen(false);
    triggerRef.current?.focus();
  }

  return (
    <div>
      <label
        id={labelId}
        htmlFor={id}
        className="block text-sm font-medium text-neutral-700 dark:text-neutral-300"
      >
        {label}
      </label>
      <div className="relative">
        <button
          ref={triggerRef}
          type="button"
          id={id}
          aria-labelledby={`${labelId} ${valueId}`}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={open ? calendarId : undefined}
          onClick={() => setOpen((v) => !v)}
          className="mt-1 flex w-full items-center gap-3 rounded-xl border border-neutral-300 px-4 py-3 text-left transition hover:bg-neutral-50 focus-visible:border-emerald-500 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-emerald-500 dark:border-neutral-700 dark:hover:bg-neutral-800/50"
        >
          <span className="text-emerald-600 dark:text-emerald-400">
            <CalendarIcon />
          </span>
          <span id={valueId} className="flex-1 text-sm font-medium">
            {formatDateLabel(dateKey)}
          </span>
          <ChevronDownIcon
            className={`h-4 w-4 shrink-0 text-neutral-400 transition-transform duration-200 dark:text-neutral-500 ${
              open ? "rotate-180" : ""
            }`}
          />
        </button>

        <input type="hidden" name={name} value={dateKey} />

        {open && (
          <div
            ref={calendarRef}
            id={calendarId}
            role="dialog"
            aria-label={`Choose ${label.toLowerCase()}`}
            className="absolute left-0 right-0 top-full z-20 mt-2 max-h-[70vh] overflow-y-auto rounded-xl border border-neutral-200 bg-white p-3 shadow-lg dark:border-neutral-800 dark:bg-neutral-900"
          >
            <DayPicker
              mode="single"
              required
              autoFocus
              selected={dateKeyToLocalDate(dateKey)}
              onSelect={select}
              defaultMonth={dateKeyToLocalDate(dateKey)}
              numberOfMonths={1}
              navLayout="around"
              showOutsideDays
              fixedWeeks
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
              modifiersClassNames={{
                selected:
                  "rounded-lg bg-emerald-600 text-white! dark:bg-emerald-400 dark:text-emerald-950!",
              }}
              classNames={{
                months: "rdp-months mx-auto",
                weekday: "rdp-weekday text-neutral-500 dark:text-neutral-400",
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}